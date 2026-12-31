<script setup lang="ts">
/** L'assiette de l'accueil : une part par repas, visible quand il est noté. */
defineProps<{ filled: boolean[] }>()
</script>

<template>
  <svg viewBox="0 0 200 400" aria-hidden="true">
    <circle cx="194" cy="208" r="192" fill="var(--nutrition-ombre)" />
    <circle cx="200" cy="200" r="192" fill="var(--blanc)" />
    <circle cx="200" cy="200" r="160" fill="var(--assiette-bord)" />
    <circle cx="203" cy="203" r="157" fill="var(--assiette-fond)" />
    <path
      d="M200 200V50M200 200L94 94M200 200H50M200 200L94 306"
      stroke="var(--assiette-parts)"
      stroke-width="2"
      stroke-dasharray="5 7"
    />
    <g :class="{ filled: filled[0] }">
      <path d="M196 186V54A146 146 0 0 0 103 93Z" fill="var(--aliment-cereale)" />
      <circle cx="150" cy="86" r="15" fill="var(--aliment-banane)" />
      <circle cx="178" cy="104" r="15" fill="var(--aliment-banane-vive)" />
      <circle cx="163" cy="132" r="13" fill="var(--aliment-banane)" />
      <g fill="var(--aliment-banane-coeur)" class="filled">
        <circle cx="150" cy="86" r="4" />
        <circle cx="178" cy="104" r="4" />
        <circle cx="163" cy="132" r="4" />
      </g>
      <circle cx="180" cy="72" r="6" fill="var(--aliment-myrtille)" />
      <circle cx="132" cy="108" r="6" fill="var(--aliment-myrtille)" />
    </g>
    <g :class="{ filled: filled[1] }">
      <path d="M186 194L93 103A146 146 0 0 0 54 194Z" fill="var(--aliment-riz)" />
      <path
        d="M120 184C112 166 124 150 142 154C162 158 172 176 164 187C152 196 128 196 120 184Z"
        fill="var(--aliment-poulet)"
      />
      <path
        d="M130 180L140 162M143 184L152 166"
        stroke="var(--aliment-poulet-grille)"
        stroke-width="4"
        stroke-linecap="round"
      />
      <circle cx="92" cy="134" r="13" fill="var(--aliment-brocoli)" />
      <circle cx="80" cy="150" r="13" fill="var(--aliment-brocoli-clair)" />
      <circle cx="99" cy="153" r="12" fill="var(--aliment-brocoli)" />
      <circle cx="78" cy="174" r="11" fill="var(--aliment-brocoli-clair)" />
    </g>
    <g :class="{ filled: filled[2] }">
      <path d="M186 206H54A146 146 0 0 0 93 297Z" fill="var(--aliment-yaourt)" />
      <circle cx="84" cy="228" r="12" fill="var(--aliment-framboise)" />
      <circle cx="110" cy="236" r="12" fill="var(--aliment-fraise)" />
      <circle cx="88" cy="256" r="12" fill="var(--aliment-fraise)" />
      <circle cx="112" cy="262" r="9" fill="var(--aliment-myrtille)" />
      <circle cx="138" cy="224" r="9" fill="var(--aliment-myrtille)" />
    </g>
    <g :class="{ filled: filled[3] }">
      <path d="M196 214L103 307A146 146 0 0 0 196 346Z" fill="var(--aliment-salade)" />
      <path
        d="M136 306C140 282 162 264 184 262C194 280 190 312 172 330C156 330 142 322 136 306Z"
        fill="var(--aliment-saumon)"
      />
      <path
        d="M152 314C152 296 166 282 180 278M166 322C166 308 174 298 184 294"
        stroke="var(--aliment-saumon-clair)"
        stroke-width="4"
        fill="none"
        stroke-linecap="round"
      />
    </g>
  </svg>
</template>

<style scoped>
svg {
  overflow: visible;
}
g {
  opacity: 0;
  transition: opacity 0.5s;
}
g.filled {
  opacity: 1;
}
</style>
