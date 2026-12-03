const phoneWorkspace = document.getElementById('phoneWorkspace')!;
const phoneResizeHandle = document.getElementById('phoneResizeHandle')!;

function startPhoneResizeDrag(event: MouseEvent) {
    event.preventDefault();
    const startX = event.clientX;
    const startWidth = phoneWorkspace.getBoundingClientRect().width;
    function resizePhoneWithMouse(moveEvent: MouseEvent) {
        // The CSS limits of the phone view hold this width in range.
        phoneWorkspace.style.width = `${startWidth + startX - moveEvent.clientX}px`;
        // The main diagram area changed its width, so its parts draw again as after a window resize.
        window.dispatchEvent(new Event('resize'));
    }
    function stopPhoneResizeDrag() {
        document.removeEventListener('mousemove', resizePhoneWithMouse);
        document.removeEventListener('mouseup', stopPhoneResizeDrag);
    }
    document.addEventListener('mousemove', resizePhoneWithMouse);
    document.addEventListener('mouseup', stopPhoneResizeDrag);
}
phoneResizeHandle.addEventListener('mousedown', startPhoneResizeDrag);
