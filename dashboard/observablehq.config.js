// Observable Framework configuration. Source root is src/, build output is dist/.
// Framework generates relative links so the built site works cleanly on GitHub Pages.
export default {
  root: "src",
  output: "dist",
  title: "Rancaekek Puting Beliung Explorer",
  theme: ["air", "alt", "wide"],
  sidebar: false,
  toc: false,
  pager: false,
  pages: [],
  head: `<link rel="icon" type="image/svg+xml" href="data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 24 24%22%3E%3Cpath d=%22M3 5.5C3 4.1 7 3 12 3s9 1.1 9 2.5S17 8 12 8 3 6.9 3 5.5Z%22 fill=%22%231d5fb0%22/%3E%3Cpath d=%22M5.5 9.5C5.5 8.5 8.4 7.8 12 7.8s6.5.7 6.5 1.7-2.9 1.7-6.5 1.7-6.5-.7-6.5-1.7Z%22 fill=%22%234f6475%22/%3E%3Cpath d=%22M8 13.5c0-.7 1.8-1.2 4-1.2s4 .5 4 1.2-1.8 1.2-4 1.2-4-.5-4-1.2Z%22 fill=%22%23a2431a%22/%3E%3Cpath d=%22M10 17.3c0-.5.9-.9 2-.9s2 .4 2 .9-.9.9-2 .9-2-.4-2-.9Z%22 fill=%22%23a2431a%22/%3E%3Ccircle cx=%2211.8%22 cy=%2220.6%22 r=%221.1%22 fill=%22%230b0b0b%22/%3E%3C/svg%3E">
<script async src="https://www.googletagmanager.com/gtag/js?id=G-L3F1GTZ0HR"></script>
<script>
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  gtag('js', new Date());
  gtag('config', 'G-L3F1GTZ0HR');
</script>`,
  globalStylesheets: [],
  footer: 'Data: ARCO-ERA5, Google DeepMind PARDIG-NRT &amp; WeatherNext 3 (0.05°/0.1°), Himawari-9 AHI, UKMO 10 km (Open-Meteo), Copernicus GLO-30 DEM, ESA WorldCover 2021, Sentinel-1 RTC &amp; Sentinel-2 L2A. Physics simulations: WRF v4.8.1 (1 km to 37 m LES) &amp; CM1 cm1r22.0 (50 m to 25 m). Built with Observable Framework, D3.js &amp; Three.js. Built on weekends with ❤️ by <a href="https://benny.istan.to" target="_blank" rel="noopener">Benny Istanto</a>. Source: <a href="https://github.com/bennyistanto/ai2les-rancaekek" target="_blank" rel="noopener">ai2les-rancaekek</a>.'
};
