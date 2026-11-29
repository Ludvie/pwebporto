
/* ==========================================
   INTEGRASI BERANDA DENGAN SUPABASE
   PORTOFOLIO LUDVIE
========================================== */

(function () {

    "use strict";

    const MAX_FEATURED = 6;

    let supabase;
    let bucket;
    let categories;


    // ======================================
    // PEMBUAT ELEMEN HTML
    // ======================================

    function element(tag, className, text) {

        const node = document.createElement(tag);

        if (className) {
            node.className = className;
        }

        if (text !== undefined && text !== null) {
            node.textContent = text;
        }

        return node;

    }


    // ======================================
    // FOTO SAMPUL PENGALAMAN
    // ======================================

    function getCover(item) {

        const docs = [
            ...(item.experience_documentation || [])
        ];

        return docs

            .filter(doc =>
                /\.(jpg|jpeg|png|webp|gif|avif)$/i.test(
                    doc.storage_path
                )
            )

            .sort((a, b) =>

                Number(b.is_cover) -
                Number(a.is_cover) ||

                a.sort_order - b.sort_order

            )[0] || null;

    }


    async function createCover(item) {

        const cover = getCover(item);

        if (!cover) return null;

        try {

            const { data, error } = await supabase

                .storage

                .from(bucket)

                .createSignedUrl(
                    cover.storage_path,
                    600
                );

            if (error || !data?.signedUrl) {

                return null;

            }


            const wrapper = element(

                "div",

                "w-full md:w-56 shrink-0 " +
                "overflow-hidden rounded-2xl " +
                "bg-pink-50"

            );


            const img = element(

                "img",

                "w-full h-48 md:h-40 object-contain"

            );


            img.src = data.signedUrl;

            img.alt =
                cover.alt_text ||
                cover.title ||
                item.title;

            img.loading = "lazy";

            img.decoding = "async";


            img.addEventListener(
                "error",
                () => wrapper.remove(),
                { once: true }
            );


            wrapper.appendChild(img);

            return wrapper;


        } catch (error) {

            console.warn(
                "Foto sampul tidak dapat dimuat:",
                item.title
            );

            return null;

        }

    }


    // ======================================
    // MEMBUAT KARTU PENGALAMAN
    // ======================================

    async function createExperienceCard(item) {

        const card = element(

            "article",

            "exp-card bg-white p-6 md:p-8 " +
            "rounded-[24px] border border-gray-100 " +
            "flex flex-col md:flex-row gap-6 " +
            "md:items-center"

        );


        card.dataset.experienceId = item.id;


        // FOTO DOKUMENTASI

        const cover = await createCover(item);

        if (cover) {

            card.appendChild(cover);

        }


        // INFORMASI PENGALAMAN

        const content = element(

            "div",

            "flex-1 min-w-0"

        );


        // KATEGORI

        content.appendChild(

            element(

                "p",

                "text-rose-500 text-[10px] " +
                "font-black uppercase tracking-widest mb-3",

                categories[item.category] ||
                "Pengalaman"

            )

        );


        // JUDUL PENGALAMAN

        content.appendChild(

            element(

                "h3",

                "text-xl font-black text-gray-900",

                item.title

            )

        );


        // JABATAN

        if (item.role) {

            content.appendChild(

                element(

                    "p",

                    "font-aesthetic italic " +
                    "text-pink-500 mt-2",

                    item.role

                )

            );

        }


        // ORGANISASI

        if (item.organization) {

            content.appendChild(

                element(

                    "p",

                    "text-xs text-gray-500 mt-2",

                    item.organization

                )

            );

        }


        // PERIODE

        if (item.period) {

            content.appendChild(

                element(

                    "p",

                    "text-rose-400 text-[10px] " +
                    "font-bold uppercase tracking-widest mt-3",

                    item.period

                )

            );

        }


        // DESKRIPSI

        if (item.description) {

            content.appendChild(

                element(

                    "p",

                    "text-sm text-gray-500 " +
                    "leading-relaxed mt-4",

                    item.description

                )

            );

        }


        // KEAHLIAN

        const skills = element(

            "div",

            "flex flex-wrap gap-2 mt-4"

        );


        (item.skills || [])

            .slice(0, 4)

            .forEach(skill => {

                skills.appendChild(

                    element(

                        "span",

                        "px-3 py-1.5 rounded-full " +
                        "bg-pink-50 text-pink-600 " +
                        "text-[10px] font-semibold",

                        skill

                    )

                );

            });


        if (skills.childElementCount) {

            content.appendChild(skills);

        }


        // JUMLAH DOKUMENTASI

        const totalDocs =
            (item.experience_documentation || []).length;


        if (totalDocs > 0) {

            content.appendChild(

                element(

                    "p",

                    "text-[10px] text-gray-500 mt-4",

                    totalDocs + " Dokumentasi"

                )

            );

        }


        card.appendChild(content);

        return card;

    }


    // ======================================
    // MEMUAT PENGALAMAN UNGGULAN
    // ======================================

    async function renderHomepageExperiences() {

        const section =
            document.getElementById("experience");

        if (!section) return;


        const container =
            section.querySelector(".space-y-4");

        if (!container) {

            console.warn(
                "Container pengalaman tidak ditemukan."
            );

            return;

        }


        // GANTI JUDUL SECTION

        const heading = section.querySelector("h2");

        if (heading) {

            heading.textContent =
                "Pengalaman & Perjalanan.";

        }


        const label =
            section.querySelector(".section-label");

        if (label) {

            label.textContent =
                "Jejak Perjalanan";

        }


        // STATUS PEMUATAN

        container.replaceChildren(

            element(

                "p",

                "text-sm text-gray-400 text-center py-8",

                "Memuat pengalaman..."

            )

        );


        try {

            // HUBUNGKAN SUPABASE

            const config = await import(
                "./supabase-config.js"
            );


            supabase = config.supabase;

            bucket = config.STORAGE_BUCKET;

            categories = config.CATEGORIES;


            // AMBIL PENGALAMAN UNGGULAN

            const { data, error } = await supabase

                .from("experiences")

                .select(`
                    *,
                    experience_documentation (
                        *
                    )
                `)

                .eq("is_published", true)

                .eq("is_featured", true)

                .order("sort_order", {
                    ascending: true
                })

                .order("created_at", {
                    ascending: false
                })

                .limit(MAX_FEATURED);


            if (error) {

                throw error;

            }


            const experiences = data || [];


            // JIKA BELUM ADA PENGALAMAN UNGGULAN

            if (!experiences.length) {

                container.replaceChildren(

                    element(

                        "p",

                        "text-sm text-gray-400 " +
                        "text-center py-8",

                        "Belum ada pengalaman unggulan."

                    )

                );

                return;

            }


            // MEMBUAT SELURUH KARTU

            const cards = await Promise.all(

                experiences.map(
                    createExperienceCard
                )

            );


            container.replaceChildren(...cards);


            // ANIMASI GSAP

            if (

                window.gsap &&

                window.ScrollTrigger &&

                !window.matchMedia(
                    "(prefers-reduced-motion: reduce)"
                ).matches

            ) {

                cards.forEach(card => {

                    window.gsap.from(card, {

                        opacity: 0,

                        y: 25,

                        duration: 0.65,

                        ease: "power2.out",

                        scrollTrigger: {

                            trigger: card,

                            start: "top 95%",

                            once: true

                        }

                    });

                });


                window.ScrollTrigger.refresh();

            }


            console.log(

                "Pengalaman unggulan berhasil dimuat: " +
                experiences.length

            );


        } catch (error) {

            console.error(
                "Gagal memuat pengalaman:",
                error
            );


            const errorBox = element(

                "div",

                "text-center py-8"

            );


            const message = element(

                "p",

                "text-sm text-gray-500 mb-4",

                "Pengalaman belum dapat dimuat."

            );


            const retry = element(

                "button",

                "px-5 py-3 rounded-full " +
                "bg-pink-50 text-pink-600 " +
                "text-xs font-bold",

                "Coba Lagi"

            );


            retry.type = "button";

            retry.addEventListener(
                "click",
                renderHomepageExperiences
            );


            errorBox.append(message, retry);

            container.replaceChildren(errorBox);

        }

    }


    // ======================================
    // INISIALISASI
    // ======================================

    if (document.readyState === "loading") {

        document.addEventListener(

            "DOMContentLoaded",

            renderHomepageExperiences,

            { once: true }

        );

    } else {

        renderHomepageExperiences();

    }

})();
