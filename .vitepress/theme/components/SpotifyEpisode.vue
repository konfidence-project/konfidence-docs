<script setup lang="ts">
import { nextTick, ref } from 'vue'

defineProps<{
  episodeId: string
  title: string
}>()

const loaded = ref(false)
const player = ref<HTMLIFrameElement | null>(null)

async function loadPlayer() {
  loaded.value = true
  await nextTick()
  player.value?.focus()
}
</script>

<template>
  <div class="spotify-episode">
    <iframe
      v-if="loaded"
      ref="player"
      :src="`https://open.spotify.com/embed/episode/${episodeId}`"
      :title="title"
      width="100%"
      height="152"
      allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
      allowfullscreen
      loading="lazy"
    ></iframe>
    <div v-else class="spotify-placeholder">
      <p>The player connects to Spotify when you load it.</p>
      <button type="button" @click="loadPlayer">Load Spotify player</button>
    </div>
    <p class="spotify-link">
      <a :href="`https://open.spotify.com/episode/${episodeId}`">Listen on Spotify</a>
    </p>
  </div>
</template>

<style scoped>
.spotify-episode {
  margin: 24px 0;
}

iframe {
  display: block;
  min-width: 280px;
  border: 0;
  border-radius: 12px;
}

.spotify-placeholder {
  display: flex;
  min-height: 152px;
  flex-direction: column;
  align-items: flex-start;
  justify-content: center;
  gap: 12px;
  padding: 20px;
  border: 1px solid var(--konfidence-surface-border);
  border-radius: 12px;
  background: var(--konfidence-gradient-surface);
}

.spotify-placeholder p {
  margin: 0;
  color: var(--vp-c-text-2);
  font-size: 14px;
}

button {
  padding: 8px 16px;
  border: 1px solid var(--konfidence-orange);
  border-radius: 6px;
  background: var(--konfidence-gradient-action);
  color: #242424;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
}

button:hover {
  border-color: var(--vp-c-text-1);
}

button:focus-visible,
iframe:focus-visible {
  outline: 2px solid var(--vp-c-brand-1);
  outline-offset: 4px;
}

.spotify-link {
  margin: 12px 0 0;
}
</style>
