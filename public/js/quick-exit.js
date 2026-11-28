const btn = document.getElementById('quickExitBtn');

if (btn) {
  const exitUrl = btn.dataset.exitUrl || 'https://vi.wikipedia.org/wiki/Trang_Ch%C3%ADnh';
  const triggerExit = () => {
    window.location.replace(exitUrl);
  };

  btn.addEventListener('click', triggerExit);

  let lastEscAt = 0;
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    const now = Date.now();
    if (now - lastEscAt <= 700) {
      triggerExit();
    }
    lastEscAt = now;
  });
}
