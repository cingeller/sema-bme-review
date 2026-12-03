(() => {
  for (const table of document.querySelectorAll('table')) {
    if (table.closest('.scroll, .sema-wide-table')) continue;
    const frame = document.createElement('div');
    frame.className = 'sema-wide-table';
    frame.tabIndex = 0;
    frame.setAttribute('role','region');
    frame.setAttribute('aria-label','表格，宽表可左右滑动');
    table.before(frame);
    frame.append(table);
  }
  if (!('HTMLDialogElement' in window)) return;
  const dialog = document.createElement('dialog');
  dialog.className = 'sema-image-dialog';
  dialog.setAttribute('aria-label','课件图预览');
  dialog.innerHTML = '<div class="sema-image-bar"><button type="button" class="sema-image-size">放大</button><button type="button" class="sema-image-close">关闭图片</button></div><div class="sema-image-viewport"><img alt=""></div>';
  document.body.append(dialog);
  const viewport=dialog.querySelector('.sema-image-viewport');
  const picture=viewport.querySelector('img');
  const size=dialog.querySelector('.sema-image-size');
  let previous=null;
  const open=(img) => {
    previous=img;
    picture.src=img.currentSrc || img.src;
    picture.alt=img.alt;
    viewport.dataset.zoom='false';
    size.textContent='放大';
    viewport.scrollTop=0; viewport.scrollLeft=0;
    dialog.showModal();
    dialog.querySelector('.sema-image-close').focus();
  };
  size.addEventListener('click',() => {
    const zoom=viewport.dataset.zoom!=='true';
    viewport.dataset.zoom=String(zoom);
    size.textContent=zoom?'适应屏幕':'放大';
  });
  dialog.querySelector('.sema-image-close').addEventListener('click',() => dialog.close());
  dialog.addEventListener('click',e => { if(e.target===dialog) dialog.close(); });
  dialog.addEventListener('close',() => { picture.removeAttribute('src'); if(previous)previous.focus(); });
  for (const img of document.querySelectorAll('img:not(.sema-image-viewport img)')) {
    if(img.closest('a,button') || img.getAttribute('width')==='1') continue;
    img.classList.add('sema-image-trigger');
    img.tabIndex=0;
    img.setAttribute('role','button');
    img.setAttribute('aria-label',`放大图片 ${img.alt || ''}`.trim());
    img.addEventListener('click',() => open(img));
    img.addEventListener('keydown',e => { if(['Enter',' '].includes(e.key)) { e.preventDefault(); open(img); } });
  }
})();

(() => {
  const script=document.currentScript;
  if(!script||!document.querySelector('article,figure,img,main'))return;
  const pen=document.createElement('script');
  pen.src=new URL('sema-ink.js',script.src);
  document.head.append(pen);
})();
