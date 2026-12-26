<script setup lang="ts">
import { ref } from "vue";

defineProps<{ mobile?: string }>();

const dialog = ref<HTMLDialogElement>();
const enlarged = ref(false);
const source = ref("");
const description = ref("");

function preview(event: MouseEvent) {
  const img = (event.currentTarget as HTMLElement).querySelector("img");
  if (!img) return;
  enlarged.value = false;
  source.value = img.currentSrc || img.src;
  description.value = img.alt;
  dialog.value?.showModal();
}
</script>

<template>
  <button type="button" class="zoom" @click="preview">
    <picture>
      <source v-if="mobile" media="(max-width: 620px)" :srcset="mobile" />
      <slot />
    </picture>
    <i class="fa-solid fa-magnifying-glass-plus" aria-hidden="true"></i>
    <span class="visually-hidden">Enlarge image</span>
  </button>
  <Teleport to="body">
    <dialog
      ref="dialog"
      aria-label="Image preview"
      @click.self="dialog?.close()"
      @close="source = ''"
    >
      <div class="toolbar">
        <button type="button" class="magnify" @click="enlarged = !enlarged">
          {{ enlarged ? "Fit to screen" : "Zoom in" }}
        </button>
        <button
          type="button"
          class="close"
          aria-label="Close image preview"
          @click="dialog?.close()"
        >
          ×
        </button>
      </div>
      <div v-if="source" class="canvas" :class="{ enlarged }" tabindex="0">
        <img :src="source" :alt="description" />
      </div>
    </dialog>
  </Teleport>
</template>

<style scoped>
.zoom {
  position: relative;
  display: block;
  width: 100%;
  overflow: hidden;
  border-radius: 9px;
  cursor: zoom-in;
  background: #f8f5ed;
}
.zoom :slotted(img) {
  width: 100%;
  height: auto;
  max-height: 500px;
  object-fit: contain;
  margin: auto;
}
.zoom:has(source) :slotted(img) {
  width: calc(100% - 42px);
}
@media (max-width: 620px) {
  .zoom:has(source) :slotted(img) {
    width: 100%;
    max-height: 425px;
  }
  .zoom:has(source) {
    padding-bottom: 18px;
  }
}
.zoom i {
  position: absolute;
  right: 5px;
  bottom: 5px;
  color: #174f40;
  background: #fffc;
  border-radius: 50%;
  width: 28px;
  line-height: 28px;
  font-size: 14px;
}
.zoom:focus-visible {
  outline-offset: -3px;
}
.visually-hidden {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
}
:global(body:has(dialog[open])) {
  overflow: hidden;
}
dialog {
  margin: auto;
  border: 0;
  padding: 0;
  background: var(--vp-c-bg);
  max-width: 96vw;
  border-radius: 10px;
}
dialog::backdrop {
  background: #101815cc;
}
.toolbar {
  display: flex;
  justify-content: flex-end;
  align-items: center;
  gap: 16px;
  padding-inline: 12px;
  color: var(--vp-c-text-1);
}
.magnify {
  font-size: 14px;
  font-weight: 600;
  min-height: 44px;
}
.close {
  display: block;
  width: 44px;
  height: 44px;
  color: var(--vp-c-text-1);
  font-size: 26px;
}
.canvas {
  max-height: calc(90dvh - 44px);
  overflow: auto;
  background: #f8f5ed;
}
.canvas img {
  width: min(96vw, 1100px);
  max-width: none;
  max-height: calc(90dvh - 44px);
  object-fit: contain;
}
.enlarged img {
  width: clamp(800px, 150vw, 1800px);
  max-height: none;
}
</style>
