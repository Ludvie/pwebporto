
/* ==========================================
   INTEGRASI BERANDA DENGAN SUPABASE
========================================== */

(function () {

    "use strict";

    const MAX_FEATURED = 6;

    const configURL = new URL(
        "js/supabase-config.js",
        document.baseURI
    ).href;

    let loading = false;


    // MEMBUAT ELEMEN HTML

    function element(tag, className, text) {

        const node = document.createElement(tag);

        if (className) {
            node.className = className;
        }

        if (text !== undefined) {
            node.textContent = text;
        }

        return node;

    }


    // MEMBUAT KARTU PENGALAMAN

    function createCard(item, categories) {

        const card = element(

            "article",

            "exp-card bg-white p-6 md:p-8 " +
            "rounded-[24px] border border-gray-100 " +
            "flex flex-col md:flex-row gap-6 md:items-center"

        );

        card.dataset.experienceId = item.id;


        const content = element(
            "div",
            "flex-1 min-w-0"
        );


        // KATEGORI

        content.appendChild(

            element(
                "p",
                "text-rose-500 text-[10px] font-black uppercase tracking-widest mb-3",
                categories[item.category] || "Pengalaman"
            )

        );


        // JUDUL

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
                    "font-aesthetic italic text-pink-500 mt-2",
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
                    "text-rose-400 text-xs font-bold mt-3",
                    item.period
                )

            );

        }


        // DESKRIPSI

        if (item.description) {

            content.appendChild(

                element(
                    "p",
                    "text-sm text-gray-500 leading-relaxed mt-4",
                    item.description
                )

            );

        }


        // KEAHLIAN

        const skills = element(
            "div",
            "flex flex-wrap gap-2 mt-4"
        );

        (item.skills || []).slice(0, 4).forEach(skill => {

            skills.appendChild(

                element(
                    "span",
                    "px-3 py-1.5 rounded-full bg-pink-50 text-pink-600 text-[10px] font-semibold",
                    skill
                )

            );

        });

        if (skills.childElementCount) {
            content.appendChild(skills);
        }


        card.appendChild(content);

        return card;

    }


    // MENAMPILKAN FOTO SAMPUL

    async function addCover(card, item, supabase, bucket) {

        try {

            const docs = [
                ...(item.experience_documentation || [])
            ];

            const cover = docs

                .filter(doc =>
                    /\.(jpg|jpeg|png|webp|gif|avif)$/i.test(
                        doc.storage_path || ""
                    )
                )

                .sort((a, b) =>
                    Number(b.is_cover) -
                    Number(a.is_cover) ||
                    a.sort_order - b.sort_order
                )[0];


            if (!cover) return;


            const { data, error } = await supabase

                .storage

                .from(bucket)

                .createSignedUrl(
                    cover.storage_path,
                    600
                );


            if (error || !data?.signedUrl) {
                return;
            }


            const wrapper = element(
                "div",
                "w-full md:w-56 shrink-0 rounded-2xl overflow-hidden bg-pink-50"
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

            card.prepend(wrapper);


        } catch (error) {

            // Jika foto gagal dimuat,
            // informasi pengalaman tetap tampil.

            console.warn(error);

        }

    }


    // MEMUAT PENGALAMAN UNGGULAN

    async function initialize() {

        if (loading) return;

        const section =
            document.getElementById("experience");

        if (!section) return;


        const container =
            section.querySelector(".space-y-4");

        if (!container) return;


        loading = true;

        let stage = "Memuat konfigurasi Supabase";


        // JUDUL SECTION

        const heading = section.querySelector("h2");

        if (heading) {

            heading.replaceChildren(

                document.createTextNode("Pengalaman & "),

                element(
                    "span",
                    "italic text-pink-500",
                    "Perjalanan."
                )

            );

        }


        const label =
            section.querySelector(".section-label");

        if (label) {
            label.textContent = "Jejak Perjalanan";
        }


        // UBAH TOMBOL MENJADI BAHASA INDONESIA

        const archiveLink = section.querySelector(
            'a[href="experience.html"]'
        );

        if (archiveLink) {

            archiveLink.textContent =
                "JELAJAHI SELURUH PENGALAMAN";

        }


        container.replaceChildren(

            element(
                "p",
                "text-center text-gray-500 py-10",
                "Memuat pengalaman..."
            )

        );


        try {

            // HUBUNGKAN SUPABASE

            const config = await import(configURL);

            const supabase = config.supabase;

            const bucket = config.STORAGE_BUCKET;

            const categories = config.CATEGORIES || {};


            stage = "Mengambil data pengalaman";


            // AMBIL DATA DARI SUPABASE

            const { data, error } = await supabase

                .from("experiences")

                .select("*, experience_documentation(*)")

                .eq("is_published", true)

                .eq("is_featured", true)

                .order("sort_order", {
                    ascending: true
                })

                .limit(MAX_FEATURED);


            if (error) {
                throw error;
            }


            const experiences = data || [];


            // JIKA DATA KOSONG

            if (!experiences.length) {

                container.replaceChildren(

                    element(
                        "p",
                        "text-center text-gray-500 py-10",
                        "Belum ada pengalaman unggulan. Atur melalui panel admin."
                    )

                );

                return;

            }


            // TAMPILKAN PENGALAMAN

            stage = "Menampilkan kartu pengalaman";

            const cards = experiences.map(item =>
                createCard(item, categories)
            );


            container.replaceChildren(...cards);


            // MUAT FOTO SECARA TERPISAH

            await Promise.all(

                experiences.map((item, index) =>

                    addCover(
                        cards[index],
                        item,
                        supabase,
                        bucket
                    )

                )

            );


            // PERBARUI POSISI ANIMASI LAMA

            if (window.ScrollTrigger) {

                try {

                    window.ScrollTrigger.refresh();

                } catch (animationError) {

                    console.warn(animationError);

                }

            }


        } catch (error) {

            // TAMPILKAN ERROR LANGSUNG DI WEBSITE

            const errorBox = element(
                "div",
                "bg-white border border-pink-100 rounded-2xl p-8 text-center"
            );


            errorBox.append(

                element(
                    "h3",
                    "font-bold text-rose-600 mb-3",
                    "Pengalaman Gagal Dimuat"
                ),

                element(
                    "p",
                    "text-sm text-gray-600 mb-2",
                    "Tahap: " + stage
                ),

                element(
                    "p",
                    "text-xs text-gray-500 break-all mb-5",
                    error.message || String(error)
                )

            );


            const retry = element(

                "button",

                "px-6 py-3 rounded-full bg-pink-500 text-white text-xs font-bold",

                "Coba Lagi"

            );


            retry.type = "button";

            retry.addEventListener(
                "click",
                initialize
            );


            errorBox.appendChild(retry);

            container.replaceChildren(errorBox);


        } finally {

            loading = false;

        }

    }


    // JALANKAN WEBSITE

    if (document.readyState === "loading") {

        document.addEventListener(
            "DOMContentLoaded",
            initialize,
            { once: true }
        );

    } else {

        initialize();

    }

})();
