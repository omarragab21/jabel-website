<template>
  <SiteStatusPage v-if="siteGate.state === 'closed'" :settings="siteGate.settings" />
  <router-view v-else-if="siteGate.state === 'open'" />
  <SiteDoor v-else-if="siteGate.state === 'unknown'" :busy="checking" @retry="refresh" />
  <!-- Not part of the chain above: the popup belongs to a live site only. -->
  <SitePopup v-if="siteGate.state === 'open'" />
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import SiteDoor from './components/SiteDoor.vue';
import SitePopup from './components/SitePopup.vue';
import SiteStatusPage from './components/SiteStatusPage.vue';
import { siteGate } from './domain/site/siteGate';
import { checkSiteStatus } from './services/siteStatusService';

// The dashboard can close the website (Settings > Website & app status). No page of the site is
// mounted while it is not live, whatever address was opened; when it closes, the open page is taken away too. The rules are
// in domain/site/siteGate.js. This sits above the router and the layout, so no theme can leave it out.
const blocked = computed(() => siteGate.state === 'closed');
const checking = ref(false);

const refresh = async () => {
  checking.value = true;
  await checkSiteStatus();
  checking.value = false;
};

let timer = null;
const onVisible = () => { if (!document.hidden) refresh(); };
// Back / forward can bring a frozen copy of the page back from before the site closed.
const onPageShow = (event) => { if (event.persisted) refresh(); };
refresh();
onMounted(() => {
  // A visitor with the page open sees the site go down (or come back) without a manual reload.
  timer = setInterval(refresh, 30000);
  document.addEventListener('visibilitychange', onVisible);
  window.addEventListener('focus', refresh);
  window.addEventListener('online', refresh);
  window.addEventListener('pageshow', onPageShow);
});
onBeforeUnmount(() => {
  clearInterval(timer);
  document.removeEventListener('visibilitychange', onVisible);
  window.removeEventListener('focus', refresh);
  window.removeEventListener('online', refresh);
  window.removeEventListener('pageshow', onPageShow);
});

// Search engines must not index the notice page: the page's own robots tag is switched to noindex and restored
// when the site is live again.
let robotsBackup = null;
watch(blocked, (isBlocked) => {
  let tag = document.querySelector('meta[name="robots"]');
  if (isBlocked) {
    if (!tag) {
      tag = document.createElement('meta');
      tag.name = 'robots';
      document.head.appendChild(tag);
    }
    if (robotsBackup === null) robotsBackup = tag.getAttribute('content') ?? '';
    tag.setAttribute('content', 'noindex, nofollow');
  } else if (tag && robotsBackup !== null) {
    if (robotsBackup) tag.setAttribute('content', robotsBackup); else tag.remove();
    robotsBackup = null;
  }
}, { immediate: true });
</script>
