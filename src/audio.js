// Annual stories and chapter recollections each have their own narration.
export function trackForPage(page) {
  const annual = page.pageType === 'year';
  const id = annual ? `year-${page.year}` : `chapter-${String(page.chapterId).padStart(2, '0')}`;
  const localSource = typeof page.audio === 'string' ? page.audio : page.audio?.src;
  return {
    id, chapterId: page.chapterId, title: page.title,
    text: page.content, src: localSource || `assets/audio/${id}.mp3`
  };
}

const initial = {
  track: null, status: 'idle', source: null, progress: 0, elapsed: 0,
  duration: null, rate: 1, volume: 0.85, error: ''
};

function clamp(n, min, max) {
  const value = Number(n);
  return Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : min;
}

export class AudioManager {
  constructor() {
    this.state = { ...initial };
    this.listeners = new Set();
    this.generation = 0;
    this.media = null;
    this.utterance = null;
    this.charIndex = 0;
    this.speechElapsed = 0;
  }
  subscribe(listener) {
    this.listeners.add(listener);
    listener(this.state);
    return () => this.listeners.delete(listener);
  }
  update(values) {
    this.state = { ...this.state, ...values };
    for (const fn of this.listeners) fn(this.state);
  }
  release() {
    this.generation++;
    if (this.media) {
      const media = this.media;
      this.media = null;
      media.pause();
      media.removeAttribute('src');
      media.load();
    }
    if (this.utterance) {
      this.utterance = null;
      window.speechSynthesis?.cancel();
    }
  }
  stop() {
    this.release();
    this.update({ ...initial, volume: this.state.volume, rate: this.state.rate });
  }
  toggle(track = this.state.track) {
    if (!track) return;
    if (track.id === this.state.track?.id) {
      if (this.state.status === 'playing' || this.state.status === 'loading') return this.pause();
      if (this.state.status === 'paused') return this.resume();
    }
    this.play(track);
  }
  play(track) {
    if (!track) return;
    this.release();
    const generation = this.generation;
    this.charIndex = this.speechElapsed = 0;
    this.update({ ...initial, track, status: 'loading', rate: this.state.rate, volume: this.state.volume });
    if (!track.src) return this.speakFrom(0);
    const media = this.media = new Audio();
    const current = () => this.generation === generation && this.media === media;
    const updateTime = () => {
      if (!current()) return;
      const duration = Number.isFinite(media.duration) && media.duration > 0 ? media.duration : null;
      this.update({ source: 'file', elapsed: media.currentTime, duration, progress: duration ? media.currentTime / duration : 0 });
    };
    for (const event of ['loadedmetadata', 'durationchange', 'timeupdate', 'seeked']) {
      media.addEventListener(event, updateTime);
    }
    media.onplaying = () => current() && this.update({ source: 'file', status: 'playing', error: '' });
    media.onwaiting = () => current() && !media.paused && this.update({ status: 'loading' });
    media.onended = () => current() && this.update({ status: 'ended', elapsed: media.duration, progress: 1 });
    media.onerror = () => {
      if (!current()) return;
      const paused = this.state.status === 'paused';
      this.release();
      this.update({ source: 'speech', status: paused ? 'paused' : 'loading', elapsed: 0, duration: null, progress: 0 });
      if (!paused) this.speakFrom(0);
    };
    media.src = track.src;
    media.preload = 'metadata';
    media.volume = this.state.volume;
    media.playbackRate = this.state.rate;
    this.startMedia(media, current);
  }
  startMedia(media, current) {
    media.play().catch(error => {
      if (!current() || error.name === 'AbortError') return;
      if (media.error || error.name === 'NotSupportedError') {
        media.onerror?.();
      } else {
        this.update({ status: 'error', error: '声音未能播放，请再次点按播放。' });
      }
    });
  }
  pause() {
    if (!['playing', 'loading'].includes(this.state.status)) return;
    if (this.media) this.media.pause();
    else if (this.utterance) window.speechSynthesis.pause();
    this.update({ status: 'paused' });
  }
  resume() {
    if (this.state.status !== 'paused') return;
    this.update({ status: 'loading' });
    if (this.media) {
      const m = this.media;
      this.startMedia(m, () => this.media === m);
    } else if (this.utterance && window.speechSynthesis.paused) {
      window.speechSynthesis.resume();
    } else this.speakFrom(this.charIndex);
  }
  setVolume(value) {
    const volume = clamp(value, 0, 1);
    if (this.media) this.media.volume = volume;
    this.update({ volume });
    this.refreshSpeech();
  }
  setRate(value) {
    const rate = clamp(value, 0.5, 2);
    if (this.media) this.media.playbackRate = rate;
    this.update({ rate });
    this.refreshSpeech();
  }
  seek(value) {
    const progress = clamp(value, 0, 1);
    if (this.media && this.state.duration) this.media.currentTime = this.state.duration * progress;
    else if (this.state.source === 'speech' && this.state.track) {
      this.charIndex = Math.floor(progress * this.state.track.text.length);
      this.update({ progress });
      this.refreshSpeech();
    }
  }
  refreshSpeech() {
    if (!this.utterance) return;
    const paused = this.state.status === 'paused';
    this.release();
    if (!paused) this.speakFrom(this.charIndex);
  }
  speakFrom(index) {
    const synth = window.speechSynthesis;
    const text = this.state.track?.text || '';
    if (!synth || !window.SpeechSynthesisUtterance || !text) {
      this.update({ status: 'error', source: null, error: '当前设备无法朗读，可阅读本段文字稿。' });
      return;
    }
    if (index >= text.length) {
      this.utterance = null;
      this.update({ status: 'ended', progress: 1 });
      return;
    }
    // Short sentences avoid browser utterance limits. Real boundary and end
    // events drive progress even on engines with no word-boundary events.
    const sample = text.slice(index, index + 120);
    const punctuation = sample.search(/[。！？；\n]/);
    const part = punctuation < 0 ? sample : sample.slice(0, punctuation + 1);
    if (!part.trim()) return this.speakFrom(index + part.length);
    const utterance = this.utterance = new SpeechSynthesisUtterance(part);
    const generation = this.generation;
    const current = () => this.generation === generation && this.utterance === utterance;
    const voices = synth.getVoices().filter(v => /^zh[-_](?:CN|Hans)/i.test(v.lang));
    const voice = voices.find(v => /grandpa|云扬|yunyang|云健|yunjian/i.test(v.name)) || voices[0];
    if (voice) utterance.voice = voice;
    utterance.lang = 'zh-CN';
    utterance.rate = this.state.rate * 0.92;
    utterance.volume = this.state.volume;
    utterance.pitch = 0.90;
    const start = this.speechElapsed;
    this.charIndex = index;
    this.update({ source: 'speech', duration: null, progress: index / text.length });
    utterance.onstart = utterance.onresume = () => {
      if (!current()) return;
      if (this.state.status === 'paused') return synth.pause();
      this.update({ status: 'playing' });
    };
    utterance.onboundary = event => {
      if (!current()) return;
      this.charIndex = index + event.charIndex;
      this.speechElapsed = start + (event.elapsedTime || 0);
      this.update({ progress: this.charIndex / text.length, elapsed: this.speechElapsed });
    };
    utterance.onend = event => {
      if (!current()) return;
      this.utterance = null;
      this.speechElapsed = start + (event.elapsedTime || 0);
      this.charIndex = index + part.length;
      this.update({ elapsed: this.speechElapsed, progress: this.charIndex / text.length });
      if (this.state.status !== 'paused') this.speakFrom(this.charIndex);
    };
    utterance.onerror = () => {
      if (current()) this.update({ status: 'error', error: '设备朗读暂不可用，可阅读本段文字稿。' });
    };
    if (synth.paused) synth.resume();
    synth.speak(utterance);
  }
}

export const audioManager = new AudioManager();
