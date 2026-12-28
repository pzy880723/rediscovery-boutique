// Copy only the primary Chinese street address. Directions for a second entrance stay on screen.
for (const button of document.querySelectorAll('.copy-address')) {
  const text = button.closest('.card').querySelector('[data-street]');
  const status = button.nextElementSibling;
  if (!text || !status || text.textContent !== button.dataset.copy) continue;
  button.hidden = false;
  button.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(text.textContent);
      status.textContent = button.dataset.ok;
    } catch {
      const selection = window.getSelection();
      if (selection) selection.selectAllChildren(text);
      status.textContent = button.dataset.select;
    }
  });
}
