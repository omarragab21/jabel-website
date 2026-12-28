<template>
          <div class="gallery-column">
            <!-- Main Image Container -->
            <div class="main-image-container" @click="openLightbox(currentImageIndex)">
              <img 
                :src="allImages[currentImageIndex]" 
                :alt="localized(product, 'name')" 
                class="main-image"
                @error="handleImageError($event, currentImageIndex)"
              />
            </div>

            <!-- The other pictures only: the one shown above is not repeated under itself. -->
            <div class="thumbnail-row" v-if="allImages.length > 1">
              <button
                v-for="item in others"
                :key="item.index"
                type="button"
                class="thumb-box"
                :aria-label="`${localized(product, 'name')} ${item.index + 1}`"
                @click="selectImage(item.index)"
              >
                <img
                  :src="item.src"
                  :alt="localized(product, 'name')"
                  class="thumb-img"
                  @error="handleImageError($event, item.index)"
                />
              </button>
            </div>
          </div>
</template>
<script setup>
import { computed, toRefs } from 'vue';
const props = defineProps({ product: { type: Object, required: true }, allImages: { type: Array, default: () => [] }, currentImageIndex: { type: Number, default: 0 }, localized: { type: Function, required: true }, handleImageError: { type: Function, required: true } });
const emit = defineEmits(['open-lightbox', 'select-image']);
const { product, allImages, currentImageIndex, localized } = toRefs(props);
const others = computed(() => allImages.value
  .map((src, index) => ({ src, index }))
  .filter((item) => item.index !== currentImageIndex.value)
  .slice(0, 4));
const openLightbox = (index) => emit('open-lightbox', index);
const selectImage = (index) => emit('select-image', index);
</script>
