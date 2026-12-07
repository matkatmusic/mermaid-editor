export function installPhoneResizeHandle(): void {
    const phoneWorkspace = document.getElementById('phoneWorkspace')!;
    const phoneResizeHandle = document.getElementById('phoneResizeHandle')!;
    function launchDrag(event: MouseEvent): void {
        launchPhoneResizeDrag(phoneWorkspace, event);
    }
    phoneResizeHandle.addEventListener('mousedown', launchDrag);
}

function launchPhoneResizeDrag(phoneWorkspace: HTMLElement, event: MouseEvent): void {
    event.preventDefault();
    const startX = event.clientX;
    const startWidth = phoneWorkspace.getBoundingClientRect().width;
    const moveDrag = (moveEvent: MouseEvent) => setPhoneWorkspaceWidth(phoneWorkspace, startWidth + startX - moveEvent.clientX);
    const stopDrag = () => {
        document.removeEventListener('mousemove', moveDrag);
        document.removeEventListener('mouseup', stopDrag);
    };
    document.addEventListener('mousemove', moveDrag);
    document.addEventListener('mouseup', stopDrag);
}

function setPhoneWorkspaceWidth(phoneWorkspace: HTMLElement, width: number): void {
    // The CSS limits of the phone view hold this width in range.
    phoneWorkspace.style.width = `${width}px`;
    // The main diagram area changed its width, so its parts draw again as after a window resize.
    window.dispatchEvent(new Event('resize'));
}
