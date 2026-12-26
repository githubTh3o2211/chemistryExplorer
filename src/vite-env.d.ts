/// <reference types="vite/client" />
declare module 'virtual:inhalte' {
  export const bereiche: import('./content/schema').Bereich[];
  export const themen: import('./content/schema').ThemaMeta[];
  export const lernpfade: import('./content/schema').Lernpfad[];
}
declare module 'virtual:formeln' { export const formeln: import('./content/schema').FormelMitThema[]; }
declare module 'virtual:wissen' { export const glossar: import('./content/schema').GlossarEintrag[]; }
declare module 'virtual:fragen' { export const fragen: import('./content/schema').FrageMitThema[]; }
declare module '@fontsource-variable/archivo/wdth.css';
declare module '@fontsource-variable/stix-two-text';
declare module '@fontsource-variable/stix-two-text/wght-italic.css';
