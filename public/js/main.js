'use strict';

document.addEventListener('DOMContentLoaded', () => {
    const body = document.body;
    const mobileToggle = document.querySelector('[data-mobile-menu-toggle]');
    const mobileMenu = document.querySelector('[data-mobile-menu]');
    const mobileClose = document.querySelector('[data-mobile-menu-close]');
    const mobileBackdrop = document.querySelector('[data-mobile-menu-backdrop]');
    const desktopDropdowns = Array.from(document.querySelectorAll('[data-nav-dropdown]'));

    const closeDesktopDropdowns = (except = null) => {
        desktopDropdowns.forEach((dropdown) => {
            if (dropdown !== except) {
                dropdown.removeAttribute('data-open');
                const trigger = dropdown.querySelector('.nav-trigger');
                if (trigger) {
                    trigger.setAttribute('aria-expanded', 'false');
                }
            }
        });
    };

    const setMobileMenu = (isOpen) => {
        if (!mobileMenu || !mobileToggle || !mobileBackdrop) {
            return;
        }

        mobileMenu.classList.toggle('is-open', isOpen);
        mobileBackdrop.classList.toggle('is-visible', isOpen);
        mobileToggle.setAttribute('aria-expanded', String(isOpen));
        mobileToggle.setAttribute('aria-label', isOpen ? 'Close navigation menu' : 'Open navigation menu');
        mobileMenu.setAttribute('aria-hidden', String(!isOpen));
        mobileMenu.inert = !isOpen;
        body.classList.toggle('is-menu-open', isOpen);

        if (isOpen) {
            const firstFocusable = mobileMenu.querySelector('button, a, summary');
            firstFocusable?.focus();
        } else {
            mobileToggle.focus();
        }
    };

    mobileToggle?.addEventListener('click', () => {
        setMobileMenu(mobileToggle.getAttribute('aria-expanded') !== 'true');
    });
    mobileClose?.addEventListener('click', () => setMobileMenu(false));
    mobileBackdrop?.addEventListener('click', () => setMobileMenu(false));

    document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape') {
            if (mobileMenu?.classList.contains('is-open')) {
                setMobileMenu(false);
                return;
            }

            closeDesktopDropdowns();
        }
    });

    desktopDropdowns.forEach((dropdown) => {
        const trigger = dropdown.querySelector('.nav-trigger');
        if (!trigger) {
            return;
        }

        trigger.addEventListener('click', () => {
            const shouldOpen = dropdown.getAttribute('data-open') !== 'true';
            closeDesktopDropdowns(dropdown);
            if (shouldOpen) {
                dropdown.setAttribute('data-open', 'true');
                trigger.setAttribute('aria-expanded', 'true');
            }
        });
    });

    document.addEventListener('click', (event) => {
        if (!desktopDropdowns.some((dropdown) => dropdown.contains(event.target))) {
            closeDesktopDropdowns();
        }
    });

    document.querySelectorAll('.mobile-nav-group details').forEach((details) => {
        details.addEventListener('toggle', () => {
            if (!details.open) {
                return;
            }

            document.querySelectorAll('.mobile-nav-group details[open]').forEach((openDetails) => {
                if (openDetails !== details) {
                    openDetails.open = false;
                }
            });
        });
    });

    document.querySelectorAll('[data-placeholder-url="true"]').forEach((placeholderLink) => {
        placeholderLink.addEventListener('click', (event) => {
            event.preventDefault();
        });
    });

    window.addEventListener('resize', () => {
        if (window.innerWidth > 1060 && mobileMenu?.classList.contains('is-open')) {
            setMobileMenu(false);
        }
    });

    const revealItems = document.querySelectorAll('.homepage .reveal');
    if ('IntersectionObserver' in window && revealItems.length) {
        revealItems.forEach((item) => {
            item.style.animationPlayState = 'paused';
        });

        const revealObserver = new IntersectionObserver((entries, observer) => {
            entries.forEach((entry) => {
                if (!entry.isIntersecting) {
                    return;
                }

                entry.target.style.animationPlayState = 'running';
                observer.unobserve(entry.target);
            });
        }, { threshold: 0.12 });

        revealItems.forEach((item) => revealObserver.observe(item));
    }

    const gallery = document.querySelector('[data-gallery]');
    const galleryModal = document.querySelector('[data-gallery-modal]');
    const galleryItems = gallery ? Array.from(gallery.querySelectorAll('.license-gallery__item')) : [];

    if (gallery && galleryItems.length) {
        const galleryTrack = gallery.querySelector('.license-gallery__grid');
        const galleryCurrent = gallery.querySelector('[data-gallery-current]');
        const galleryPrev = gallery.querySelector('[data-gallery-prev]');
        const galleryNext = gallery.querySelector('[data-gallery-next]');
        let galleryIndex = 0;
        let galleryPerView = 3;

        const getPerView = () => window.innerWidth <= 620 ? 1 : (window.innerWidth <= 900 ? 2 : 3);

        const updateGallery = () => {
            galleryPerView = getPerView();
            const maxIndex = Math.max(0, galleryItems.length - galleryPerView);
            galleryIndex = Math.min(galleryIndex, maxIndex);
            const step = galleryItems[0].getBoundingClientRect().width + 16;
            galleryTrack.style.transform = `translateX(-${galleryIndex * step}px)`;
            if (galleryCurrent) {
                galleryCurrent.textContent = String(galleryIndex + 1).padStart(2, '0');
            }
            if (galleryPrev) {
                galleryPrev.disabled = galleryIndex === 0;
            }
            if (galleryNext) {
                galleryNext.disabled = galleryIndex === maxIndex;
            }
        };

        galleryPrev?.addEventListener('click', () => {
            galleryIndex = Math.max(0, galleryIndex - 1);
            updateGallery();
        });
        galleryNext?.addEventListener('click', () => {
            const maxIndex = Math.max(0, galleryItems.length - galleryPerView);
            galleryIndex = Math.min(maxIndex, galleryIndex + 1);
            updateGallery();
        });
        window.addEventListener('resize', updateGallery);
        updateGallery();

        if (galleryModal) {
            const modalImage = galleryModal.querySelector('[data-gallery-modal-image]');
            const modalCaption = galleryModal.querySelector('[data-gallery-modal-caption]');
            const modalPrev = galleryModal.querySelector('[data-gallery-modal-prev]');
            const modalNext = galleryModal.querySelector('[data-gallery-modal-next]');
            const closeModalButtons = galleryModal.querySelectorAll('[data-gallery-close]');
            let modalIndex = 0;

            const setModalImage = (index) => {
                modalIndex = (index + galleryItems.length) % galleryItems.length;
                const image = galleryItems[modalIndex].querySelector('img');
                const caption = galleryItems[modalIndex].querySelector('figcaption');
                modalImage.src = image.currentSrc || image.src;
                modalImage.alt = image.alt;
                modalCaption.textContent = caption ? caption.textContent.trim() : image.alt;
            };

            const closeModal = () => {
                galleryModal.hidden = true;
                galleryModal.setAttribute('aria-hidden', 'true');
                body.classList.remove('is-lightbox-open');
            };

            gallery.querySelectorAll('[data-gallery-open]').forEach((trigger) => {
                trigger.addEventListener('click', () => {
                    setModalImage(Number(trigger.dataset.galleryOpen));
                    galleryModal.hidden = false;
                    galleryModal.setAttribute('aria-hidden', 'false');
                    body.classList.add('is-lightbox-open');
                    galleryModal.querySelector('.license-lightbox__close')?.focus();
                });
            });
            closeModalButtons.forEach((button) => button.addEventListener('click', closeModal));
            modalPrev?.addEventListener('click', () => setModalImage(modalIndex - 1));
            modalNext?.addEventListener('click', () => setModalImage(modalIndex + 1));

            document.addEventListener('keydown', (event) => {
                if (galleryModal.hidden) {
                    return;
                }
                if (event.key === 'Escape') {
                    closeModal();
                } else if (event.key === 'ArrowLeft') {
                    setModalImage(modalIndex - 1);
                } else if (event.key === 'ArrowRight') {
                    setModalImage(modalIndex + 1);
                }
            });
        }
    }

    const photoGallery = document.querySelector('[data-photo-gallery]');
    const photoGalleryModal = document.querySelector('[data-photo-gallery-modal]');
    const photoGalleryItems = photoGallery ? Array.from(photoGallery.querySelectorAll('[data-photo-gallery-item]')) : [];

    if (photoGallery && photoGalleryModal && photoGalleryItems.length) {
        const modalImage = photoGalleryModal.querySelector('[data-photo-gallery-image]');
        const modalTitle = photoGalleryModal.querySelector('[data-photo-gallery-title]');
        const modalCaption = photoGalleryModal.querySelector('[data-photo-gallery-caption]');
        const modalCounter = photoGalleryModal.querySelector('[data-photo-gallery-counter]');
        const previousButton = photoGalleryModal.querySelector('[data-photo-gallery-prev]');
        const nextButton = photoGalleryModal.querySelector('[data-photo-gallery-next]');
        const closeButtons = photoGalleryModal.querySelectorAll('[data-photo-gallery-close]');
        let photoGalleryIndex = 0;
        let previouslyFocused = null;

        const setPhotoGalleryImage = (index) => {
            photoGalleryIndex = (index + photoGalleryItems.length) % photoGalleryItems.length;
            const item = photoGalleryItems[photoGalleryIndex];
            const image = item.querySelector('img');
            const title = item.querySelector('figcaption strong');
            const caption = item.querySelector('figcaption small');

            modalImage.src = image.currentSrc || image.src;
            modalImage.alt = image.alt;
            modalTitle.textContent = title ? title.textContent : image.alt;
            modalCaption.textContent = caption ? caption.textContent : '';
            modalCounter.textContent = `${String(photoGalleryIndex + 1).padStart(2, '0')} / ${String(photoGalleryItems.length).padStart(2, '0')}`;
        };

        const closePhotoGallery = () => {
            photoGalleryModal.hidden = true;
            photoGalleryModal.setAttribute('aria-hidden', 'true');
            body.classList.remove('is-photo-gallery-lightbox-open');
            previouslyFocused?.focus();
        };

        photoGallery.querySelectorAll('[data-photo-gallery-open]').forEach((trigger) => {
            trigger.addEventListener('click', () => {
                previouslyFocused = trigger;
                setPhotoGalleryImage(Number(trigger.dataset.photoGalleryOpen));
                photoGalleryModal.hidden = false;
                photoGalleryModal.setAttribute('aria-hidden', 'false');
                body.classList.add('is-photo-gallery-lightbox-open');
                photoGalleryModal.querySelector('.photo-gallery-lightbox__close')?.focus();
            });
        });

        closeButtons.forEach((button) => button.addEventListener('click', closePhotoGallery));
        previousButton?.addEventListener('click', () => setPhotoGalleryImage(photoGalleryIndex - 1));
        nextButton?.addEventListener('click', () => setPhotoGalleryImage(photoGalleryIndex + 1));

        document.addEventListener('keydown', (event) => {
            if (photoGalleryModal.hidden) {
                return;
            }

            if (event.key === 'Escape') {
                closePhotoGallery();
            } else if (event.key === 'ArrowLeft') {
                setPhotoGalleryImage(photoGalleryIndex - 1);
            } else if (event.key === 'ArrowRight') {
                setPhotoGalleryImage(photoGalleryIndex + 1);
            }
        });
    }
});
