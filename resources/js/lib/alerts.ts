import Swal from 'sweetalert2';

// Ask the user to confirm a delete using a SweetAlert2 popup.
// Returns true if the user clicked "Yes, delete it", otherwise false.
export async function confirmDelete(
    title: string,
    text: string,
): Promise<boolean> {
    // Match the app's light/dark mode (the starter kit adds a "dark" class to <html>).
    const isDarkMode = document.documentElement.classList.contains('dark');

    const result = await Swal.fire({
        title: title,
        text: text,
        icon: 'warning',
        theme: isDarkMode ? 'dark' : 'light',
        showCancelButton: true,
        confirmButtonText: 'Yes, delete it',
        cancelButtonText: 'Cancel',
        confirmButtonColor: '#dc2626', // red
        reverseButtons: true, // put "Cancel" on the left
        focusCancel: true, // pressing Enter cancels, so nothing is deleted by accident
    });

    return result.isConfirmed;
}
