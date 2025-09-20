document.addEventListener('DOMContentLoaded', () => {
    const createNoteBtn = document.getElementById('create-note-btn');
    const noteCreationSection = document.getElementById('note-creation-section');
    const noteForm = document.getElementById('note-form');
    const notesContainer = document.querySelector('.notes-section');

    // Toggles the visibility of the "Create Note" form with a smooth animation
    if (createNoteBtn) {
        createNoteBtn.addEventListener('click', () => {
            noteCreationSection.classList.toggle('visible');
        });
    }

    // Handles the submission of the new note form
    if (noteForm) {
        noteForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const title = e.target.title.value;
            const content = e.target.content.value;

            try {
                const response = await fetch('/api/notes', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ title, content })
                });

                if (!response.ok) throw new Error('Failed to create note.');
                
                // Reload the page to show the new note rendered by the server
                window.location.reload(); 
            } catch (error) {
                console.error('Error:', error);
                alert('Could not create note. Please try again.');
            }
        });
    }

    // Handles clicking the delete button on any note card
    if (notesContainer) {
        notesContainer.addEventListener('click', async (e) => {
            // Use event delegation to find delete button clicks
            if (e.target && e.target.classList.contains('delete-btn')) {
                const noteId = e.target.getAttribute('data-id');
                const noteCard = e.target.closest('.note-card');

                // Ask for confirmation before deleting
                if (confirm('Are you sure you want to delete this note?')) {
                    try {
                        const response = await fetch(`/api/notes/${noteId}`, {
                            method: 'DELETE'
                        });
    
                        if (!response.ok) throw new Error('Failed to delete note.');
    
                        // Animate and remove the note from the view for an instant update
                        noteCard.style.transition = 'opacity 0.3s ease-out, transform 0.3s ease-out';
                        noteCard.style.opacity = '0';
                        noteCard.style.transform = 'scale(0.95)';
                        setTimeout(() => noteCard.remove(), 300);
                        
                    } catch (error) {
                        console.error('Error:', error);
                        alert('Could not delete note. Please try again.');
                    }
                }
            }
        });
    }
});