<script setup lang="ts">
// Four custom block glyphs, with stepped outlines and a shared shadow.
const glyphs = [
  'M8 0h4v7h1v3h1v2h2v2h2v1h2v4h-4v-1h-2v-2h-2v-2h-1v-2H9v2H8v2H6v2H4v1H0v-4h2v-1h2v-2h2v-2h1V7h1z',
  'M2 1h4v2h2V0h4v3h7v4h-7v2h6v4h-6v2h8v4H0v-4h8v-2H2V9h6V7H5v1H4v1H0V6h1V4h1z',
  'M2 0h16v2h-6v1h8v2H12v1h7v8h-7v1h7v2h-7v1h8v2H0v-2h8v-1H1v-2h7v-1H1V6h7V5H0V3h8V2H2z M5 8v1h3V8z M12 8v1h3V8z M5 11v1h3v-1z M12 11v1h3v-1z',
  'M1 0h18v4h-2v5h3v4h-3v7h-4v-7H8v3H7v2H5v2H0v-3h2v-2h2v-2H0V9h4V4H1z M8 4v5h5V4z'
]
</script>
<template>
  <h1 aria-label="人生重开 · 今日投胎">
    <svg viewBox="0 0 116 32" role="img" aria-label="人生重开" shape-rendering="crispEdges">
      <defs>
        <g id="word"><path v-for="(d,i) of glyphs" :key="i" :d="d" fill-rule="evenodd" :transform="'translate('+(13+23*i)+' 4)'"/></g>
        <path id="star" d="M3 0h1v2h1v1h2v1H5v1H4v2H3V5H2V4H0V3h2V2h1Z"/>
        <linearGradient id="cream" x2="0" y2="1"><stop stop-color="#fff"/><stop offset=".65" stop-color="#fffbe4"/><stop offset=".65" stop-color="#ffe7a4"/><stop offset="1" stop-color="#ffcf5e"/></linearGradient>
      </defs>
      <g fill="#193253" stroke="#193253" stroke-width="3">
        <use href="#word" y="3"/><use href="#word" y="1"/><use href="#word"/>
      </g>
      <use href="#word" fill="#a6522a" y="1.1"/>
      <use href="#word" fill="url(#cream)"/>
      <g fill="#ffdb59" stroke="#213858" stroke-width=".8"><use href="#star" x="3" y="9"/><use href="#star" x="106" y="17"/></g>
      <g fill="white"><use href="#star" transform="translate(106 5) scale(.65)"/><use href="#star" transform="translate(4 22) scale(.6)"/></g>
    </svg>
    <span class="ribbon"><i></i>今日投胎<i></i></span>
  </h1>
</template>
