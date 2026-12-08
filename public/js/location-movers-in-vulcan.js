document.querySelectorAll('.story-faq details').forEach((item) => {
    item.addEventListener('toggle', () => {
        if (!item.open) return;
        document.querySelectorAll('.story-faq details[open]').forEach((other) => {
            if (other !== item) other.open = false;
        });
    });
});
