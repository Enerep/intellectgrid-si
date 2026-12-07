/* Runs before first paint: lets CSS know scripts are on, so motion-ready states never flash. */
document.documentElement.classList.add('js');
if (/[?&]still\b/.test(location.search)) document.documentElement.classList.add('still');
