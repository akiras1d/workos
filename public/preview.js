(()=>{
 const preview=/^[^.]+\.workos-system\.pages\.dev$/.test(location.hostname);
 window.WorkOSPreview=preview;
 if(!preview)return;
 document.querySelector('link[rel="manifest"]')?.setAttribute('href','manifest-preview.webmanifest');
 document.querySelector('link[rel="icon"]')?.setAttribute('type','image/svg+xml');
 document.querySelector('link[rel="icon"]')?.setAttribute('href','preview-favicon-light.svg');
 document.querySelector('link[rel="apple-touch-icon"]')?.setAttribute('href','icons/preview-apple-touch-icon.png');
 document.querySelector('meta[name="application-name"]')?.setAttribute('content','WorkOS Prévia');
 document.querySelector('meta[name="apple-mobile-web-app-title"]')?.setAttribute('content','WorkOS Prévia');
 document.title='WorkOS Prévia · Centro de operações';
})();
