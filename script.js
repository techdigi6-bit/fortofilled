/* ==========================================================================
   ProtoFino — Portfolio Interactivity, 4 Projects, Form & WhatsApp Helper
   Ubah konfigurasi kontak di SITE_CONFIG sesuai data asli Anda.
   ========================================================================== */

const SITE_CONFIG = {
  teamName: 'Tim ProtoFino',
  brandName: 'ProtoFino',
  email: 'halo@protofino.dev',
  // Format internasional tanpa "+" atau spasi untuk URL wa.me
  whatsappNumber: '6281234567890',
  whatsappDisplay: '+62 812-3456-7890',
  // Opsional: isi dengan endpoint Formspree / API backend jika ingin kirim email otomatis
  // Contoh: 'https://formspree.io/f/xxxxxxx'
  formEndpoint: '',
  defaultWaMessages: {
    general: 'Halo Tim ProtoFino, kami melihat portofolio agensi Anda dan ingin berdiskusi tentang pembuatan website/aplikasi.',
    'project-inquiry': 'Halo Tim ProtoFino, kami tertarik bekerja sama untuk membuat aplikasi custom dan ingin konsultasi kebutuhan proyek.'
  }
};

const PROJECTS = [
  {
    id: 'warungkita-pos',
    index: '01',
    title: 'WarungKita POS',
    subtitle: 'Aplikasi Kasir Toko Kelontong & Inventaris',
    categories: ['web-app', 'dashboard'],
    categoryLabel: 'Web App & POS',
    year: '2026',
    image: 'assets/project-warungkita.jpg',
    alt: 'Tampilan aplikasi kasir toko kelontong WarungKita POS dengan katalog produk, keranjang belanja, dan laporan penjualan',
    shortDesc: 'Aplikasi kasir toko kelontong terpadu dengan katalog produk bergambar, barcode scanner kamera, cetak struk & label barcode, pembayaran digital QRIS, manajemen shift karyawan dengan PIN, serta laporan penjualan harian real-time.',
    challenge: 'Pemilik toko kelontong kesulitan melacak stok barang masuk-keluar, mempercepat antrean transaksi, dan memisahkan akses antar kasir saat pergantian shift.',
    solution: 'Membangun aplikasi POS responsif berbasis React 19 dan TypeScript dengan pemindai barcode kamera, sinkronisasi real-time multi-tab, pencetakan struk termal otomatis, dan kontrol hak akses berbasis PIN.',
    features: [
      'Kasir cepat dengan keranjang, diskon, & barcode scanner kamera',
      'Manajemen inventaris, status stok, & cetak label barcode',
      'Pembayaran tunai & digital lengkap dengan QRCode serta cetak struk',
      'Manajemen karyawan, pergantian shift PIN, & laporan harian Recharts'
    ],
    stats: [
      { value: '5', label: 'Modul Terpadu' },
      { value: 'Real-Time', label: 'Sinkronisasi Multi-Tab' },
      { value: 'QR & Barcode', label: 'Siap Cetak' }
    ],
    stack: ['React 19', 'TypeScript', 'Vite', 'Tailwind CSS', 'Recharts', 'JsBarcode', 'QRCode'],
    demoUrl: 'demos/kasir/index.html',
    repoUrl: 'https://github.com/'
  },
  {
    id: 'absenku',
    index: '02',
    title: 'AbsenKu',
    subtitle: 'Mobile PWA Absensi Karyawan & Dashboard Admin HRD',
    categories: ['web-app', 'dashboard', 'pwa'],
    categoryLabel: 'PWA & HRD',
    year: '2026',
    image: 'assets/project-absenku.png',
    alt: 'Tampilan aplikasi absensi karyawan AbsenKu pada dashboard admin HRD dan smartphone PWA dengan fitur GPS geofencing dan selfie',
    shortDesc: 'Sistem absensi karyawan berbasis Mobile Progressive Web App (PWA) dan Dashboard Admin HRD dengan GPS geofencing (rumus Haversine), foto selfie kehadiran, pengajuan cuti/izin, monitoring real-time, dan ekspor laporan CSV Excel.',
    challenge: 'Perusahaan kesulitan memastikan validitas lokasi kehadiran karyawan, memantau keterlambatan harian lintas departemen, dan merekap pengajuan cuti yang masih tersebar di chat manual.',
    solution: 'Membangun aplikasi web Python Flask dan SQLite yang installable sebagai PWA di Android/iOS dengan validasi radius GPS + foto selfie di sisi mobile serta panel HRD terpadu lengkap dengan approval cuti dan ekspor CSV.',
    features: [
      'Check-in/out real-time dengan GPS geofencing (Haversine) & mode WFH',
      'Foto selfie kehadiran kamera depan & riwayat bulanan karyawan',
      'Dashboard HRD: KPI, tren 7 hari, persentase departemen, & link Maps',
      'Approval cuti/izin, manajemen shift, & ekspor laporan CSV (Excel)'
    ],
    stats: [
      { value: 'PWA', label: 'Android & iOS' },
      { value: 'GPS + Foto', label: 'Validasi Kehadiran' },
      { value: 'CSV Excel', label: 'Ekspor Laporan' }
    ],
    stack: ['Python', 'Flask', 'SQLite', 'PWA', 'Werkzeug', 'pytest'],
    demoUrl: 'demos/absen/index.html',
    repoUrl: 'https://github.com/'
  },
  {
    id: 'nusantara-sales',
    index: '03',
    title: 'NusantaraSales',
    subtitle: 'AI Sales Command Center & Analitik Penjualan',
    categories: ['dashboard', 'ai'],
    categoryLabel: 'Dashboard & AI',
    year: '2026',
    image: 'assets/project-nusantarasales.jpg',
    alt: 'Tampilan dashboard analitik NusantaraSales bergaya Liquid Glass dengan tren penjualan, target bulanan, dan asisten AI Pip',
    shortDesc: 'Dashboard pemantauan penjualan interaktif bergaya Liquid Glass dengan visualisasi tren harian & mingguan, pangsa channel, target bulanan, manajemen order & detail pelanggan, Command Bar (Ctrl+K), serta asisten AI Pip (Ctrl+J).',
    challenge: 'Tim penjualan membutuhkan pusat kendali analitik yang cepat dibaca untuk memantau tren pendapatan lintas channel tanpa tenggelam dalam tabel data statis.',
    solution: 'Mengembangkan antarmuka Liquid Glass dengan 4 palet warna (terang & gelap), animasi transisi halus berbasis Motion, Command Bar cepat, dan integrasi asisten AI Gemini untuk membantu membaca insight penjualan.',
    features: [
      'Visualisasi tren harian/mingguan, pangsa channel, & target bulanan',
      'Manajemen order, modal detail transaksi, & drawer pelanggan',
      'Command Bar (Ctrl+K) & asisten AI Pip (Ctrl+J) berbasis Gemini',
      '4 tema palet warna & mode terang/gelap bergaya Liquid Glass'
    ],
    stats: [
      { value: '4 Palet', label: 'Light & Dark Glass' },
      { value: 'AI Pip', label: 'Asisten Analitik' },
      { value: 'Ctrl+K', label: 'Navigasi Cepat' }
    ],
    stack: ['React 19', 'TypeScript', 'Vite', 'Tailwind CSS', 'Motion', 'Gemini AI'],
    demoUrl: 'demos/sales/index.html',
    repoUrl: 'https://github.com/'
  },
  {
    id: 'sari-sutera',
    index: '04',
    title: 'Sari & Sutera',
    subtitle: 'E-Commerce Butik Kebaya Modern & Portal Admin',
    categories: ['ecommerce', 'web-app'],
    categoryLabel: 'E-Commerce & Admin',
    year: '2026',
    image: 'assets/project-sarisutera.jpg',
    alt: 'Tampilan toko online butik kebaya Sari & Sutera pada desktop dan smartphone menampilkan koleksi kebaya modern dan portal admin',
    shortDesc: 'Toko online butik kebaya wanita modern dengan tampilan editorial, katalog koleksi (kutubaru, brokat, modern, pengantin), keranjang belanja & checkout otomatis, pelacakan pesanan (#/lacak), serta dashboard admin produk standalone (#/admin).',
    challenge: 'Brand butik kebaya memerlukan etalase digital elegan yang menonjolkan kualitas visual busana sekaligus memudahkan tim operasional mengelola stok, pesanan, dan pengiriman.',
    solution: 'Membangun storefront editorial berpadu tipografi Playfair Display & warna emerald-emas dengan checkout pengiriman instan Jabodetabek, fitur lacak pesanan real-time, dan panel admin lengkap dalam satu aplikasi.',
    features: [
      'Katalog editorial kebaya modern, kutubaru, brokat, & pengantin',
      'Cart drawer, checkout pembayaran otomatis, & pengiriman instan',
      'Halaman pelacakan status pesanan mandiri (#/lacak)',
      'Portal admin terpisah (#/admin) untuk produk, order, & pelanggan'
    ],
    stats: [
      { value: '2 Portal', label: 'Storefront & Admin' },
      { value: 'Instan', label: 'Opsi Pengiriman' },
      { value: 'Live', label: 'Pelacakan Pesanan' }
    ],
    stack: ['React 19', 'TypeScript', 'Vite', 'Tailwind CSS', 'Lucide Icons', 'Express'],
    demoUrl: 'demos/shop/index.html',
    repoUrl: 'https://github.com/'
  }
];

/* Helpers */
function buildWhatsAppUrl(message) {
  const cleanNumber = SITE_CONFIG.whatsappNumber.replace(/[^\d]/g, '');
  return `https://wa.me/${cleanNumber}?text=${encodeURIComponent(message)}`;
}

let toastTimer = null;
function showToast(message) {
  const toast = document.getElementById('toast');
  if (!toast) return;
  toast.textContent = message;
  toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.hidden = true;
  }, 3200);
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/* Populate Config Values & WhatsApp Links */
function hydrateConfig() {
  const emailDisplay = document.getElementById('contactEmailDisplay');
  if (emailDisplay) {
    emailDisplay.textContent = SITE_CONFIG.email;
    emailDisplay.href = `mailto:${SITE_CONFIG.email}`;
  }

  const phoneDisplay = document.getElementById('contactPhoneDisplay');
  if (phoneDisplay) {
    phoneDisplay.textContent = SITE_CONFIG.whatsappDisplay;
  }

  const agencyNameHero = document.getElementById('agencyNameHero');
  if (agencyNameHero) {
    agencyNameHero.textContent = SITE_CONFIG.brandName;
  }

  document.querySelectorAll('[data-wa-link]').forEach((el) => {
    const key = el.getAttribute('data-wa-link');
    const msg = SITE_CONFIG.defaultWaMessages[key] || SITE_CONFIG.defaultWaMessages.general;
    el.setAttribute('href', buildWhatsAppUrl(msg));
  });

  const yearEl = document.getElementById('currentYear');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());
}

/* Theme Toggle */
function initThemeToggle() {
  const toggleBtn = document.getElementById('themeToggle');
  if (!toggleBtn) return;

  toggleBtn.addEventListener('click', () => {
    const current = document.documentElement.getAttribute('data-theme') || 'dark';
    const next = current === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.setAttribute('content', next === 'dark' ? '#0a0f0d' : '#f6f9f7');
    try {
      localStorage.setItem('protofino-theme', next);
    } catch (e) {}
  });
}

/* Header Scroll State, Active Nav Link, Mobile Menu */
function initNavigation() {
  const header = document.getElementById('siteHeader');
  const menuToggle = document.getElementById('menuToggle');
  const mobileMenu = document.getElementById('mobileMenu');
  const navLinks = Array.from(document.querySelectorAll('.nav-link'));
  const sections = ['beranda', 'proyek', 'tentang', 'kontak']
    .map((id) => document.getElementById(id))
    .filter(Boolean);

  function updateHeader() {
    if (header) {
      header.classList.toggle('is-scrolled', window.scrollY > 18);
    }
  }
  updateHeader();
  window.addEventListener('scroll', updateHeader, { passive: true });

  if (menuToggle && mobileMenu) {
    const closeMenu = () => {
      menuToggle.setAttribute('aria-expanded', 'false');
      mobileMenu.hidden = true;
    };

    menuToggle.addEventListener('click', () => {
      const expanded = menuToggle.getAttribute('aria-expanded') === 'true';
      menuToggle.setAttribute('aria-expanded', String(!expanded));
      mobileMenu.hidden = expanded;
    });

    mobileMenu.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', closeMenu);
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !mobileMenu.hidden) closeMenu();
    });
  }

  if ('IntersectionObserver' in window && sections.length) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const id = entry.target.id;
            navLinks.forEach((link) => {
              link.classList.toggle('is-active', link.getAttribute('href') === `#${id}`);
            });
          }
        });
      },
      { rootMargin: '-40% 0px -45% 0px', threshold: 0.05 }
    );
    sections.forEach((section) => observer.observe(section));
  }

  const backToTop = document.getElementById('backToTop');
  if (backToTop) {
    backToTop.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }
}

/* Render Projects & Filter */
function renderProjects() {
  const grid = document.getElementById('projectsGrid');
  if (!grid) return;

  grid.innerHTML = PROJECTS.map((project) => {
    const tagsHtml = project.stack
      .slice(0, 4)
      .map((tech) => `<span class="tag">${escapeHtml(tech)}</span>`)
      .join('');

    const waMsg = `Halo Tim ProtoFino, saya melihat proyek ${project.title} (${project.subtitle}) di portofolio Anda dan tertarik bekerja sama untuk proyek serupa.`;

    return `
      <article class="project-card reveal is-visible" data-categories="${project.categories.join(' ')}">
        <div class="project-thumb">
          <img src="${escapeHtml(project.image)}" alt="${escapeHtml(project.alt)}" loading="lazy" width="640" height="360">
          <span class="project-num">${escapeHtml(project.index)}</span>
          <span class="project-year-badge">${escapeHtml(project.year)}</span>
        </div>
        <div class="project-content">
          <div class="project-meta-line">
            <span>${escapeHtml(project.categoryLabel)}</span>
          </div>
          <h3 class="project-title">${escapeHtml(project.title)}</h3>
          <p class="project-desc">${escapeHtml(project.shortDesc)}</p>
          <div class="card-tags">${tagsHtml}</div>
          <div class="project-footer">
            <button type="button" class="project-detail-btn" data-open-project="${escapeHtml(project.id)}">
              <span>Lihat Studi Kasus</span>
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M5 12h14"></path>
                <path d="m12 5 7 7-7 7"></path>
              </svg>
            </button>
            <div class="project-quick-links">
              <a href="${buildWhatsAppUrl(waMsg)}" class="mini-link" target="_blank" rel="noopener noreferrer" aria-label="Tanya proyek ${escapeHtml(project.title)} via WhatsApp" title="Tanya via WhatsApp">
                <svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden="true">
                  <path d="M20.52 3.48A11.86 11.86 0 0 0 12.06 0C5.5 0 .16 5.34.16 11.9c0 2.1.55 4.15 1.59 5.95L0 24l6.33-1.66a11.87 11.87 0 0 0 5.73 1.46h.01c6.55 0 11.9-5.34 11.9-11.9 0-3.18-1.24-6.17-3.45-8.42zm-8.46 18.3h-.01a9.87 9.87 0 0 1-5.03-1.38l-.36-.21-3.76.99 1-3.66-.23-.37a9.86 9.86 0 0 1-1.51-5.25c0-5.45 4.44-9.89 9.9-9.89 2.64 0 5.13 1.03 7 2.9a9.84 9.84 0 0 1 2.89 7c0 5.45-4.44 9.87-9.89 9.87zm5.43-7.4c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.8.37-.27.3-1.04 1.02-1.04 2.49s1.07 2.89 1.22 3.09c.15.2 2.1 3.21 5.09 4.5.71.31 1.27.49 1.7.63.71.23 1.36.2 1.87.12.57-.09 1.76-.72 2.01-1.41.25-.7.25-1.29.17-1.41-.07-.12-.27-.2-.57-.35z"/>
                </svg>
              </a>
              <a href="${escapeHtml(project.demoUrl)}" class="mini-link" target="_blank" rel="noopener noreferrer" aria-label="Buka demo ${escapeHtml(project.title)}" title="Live Demo">
                <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M7 17 17 7"></path>
                  <path d="M7 7h10v10"></path>
                </svg>
              </a>
            </div>
          </div>
        </div>
      </article>
    `;
  }).join('');

  // Wire up modal triggers
  grid.querySelectorAll('[data-open-project]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-open-project');
      openProjectModal(id);
    });
  });

  // Wire up filter tabs
  const filterTabs = document.getElementById('filterTabs');
  if (filterTabs) {
    const buttons = Array.from(filterTabs.querySelectorAll('.filter-btn'));
    const cards = Array.from(grid.querySelectorAll('.project-card'));

    buttons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const filter = btn.getAttribute('data-filter');
        buttons.forEach((b) => {
          const active = b === btn;
          b.classList.toggle('is-active', active);
          b.setAttribute('aria-selected', String(active));
        });

        cards.forEach((card) => {
          const cats = (card.getAttribute('data-categories') || '').split(' ');
          const match = filter === 'all' || cats.includes(filter);
          card.classList.toggle('is-hidden', !match);
        });
      });
    });
  }
}

/* Case Study Modal */
let lastFocusedEl = null;

function openProjectModal(projectId) {
  const project = PROJECTS.find((p) => p.id === projectId);
  const modal = document.getElementById('projectModal');
  if (!project || !modal) return;

  lastFocusedEl = document.activeElement;

  document.getElementById('modalImage').src = project.image;
  document.getElementById('modalImage').alt = project.alt;
  document.getElementById('modalIndex').textContent = project.index;
  document.getElementById('modalCategory').textContent = project.categoryLabel;
  document.getElementById('modalYear').textContent = project.year;
  document.getElementById('modalTitle').textContent = project.title;
  document.getElementById('modalTagline').textContent = project.subtitle;
  document.getElementById('modalChallenge').textContent = project.challenge;
  document.getElementById('modalSolution').textContent = project.solution;

  document.getElementById('modalStats').innerHTML = project.stats
    .map(
      (s) => `
        <div class="modal-stat-card">
          <strong>${escapeHtml(s.value)}</strong>
          <span>${escapeHtml(s.label)}</span>
        </div>
      `
    )
    .join('');

  document.getElementById('modalFeatures').innerHTML = project.features
    .map((f) => `<li>${escapeHtml(f)}</li>`)
    .join('');

  document.getElementById('modalStack').innerHTML = project.stack
    .map((t) => `<span class="tag">${escapeHtml(t)}</span>`)
    .join('');

  const waMsg = `Halo Tim ProtoFino, saya baru melihat studi kasus "${project.title}" di portofolio Anda. Kami tertarik membuat proyek serupa, boleh diskusi?`;
  document.getElementById('modalWaBtn').href = buildWhatsAppUrl(waMsg);
  document.getElementById('modalDemoBtn').href = project.demoUrl;
  document.getElementById('modalRepoBtn').href = project.repoUrl;

  modal.hidden = false;
  document.body.style.overflow = 'hidden';
  document.getElementById('modalClose').focus();
}

function closeProjectModal() {
  const modal = document.getElementById('projectModal');
  if (!modal || modal.hidden) return;
  modal.hidden = true;
  document.body.style.overflow = '';
  if (lastFocusedEl && typeof lastFocusedEl.focus === 'function') {
    lastFocusedEl.focus();
  }
}

function initModal() {
  const modal = document.getElementById('projectModal');
  const closeBtn = document.getElementById('modalClose');
  if (!modal || !closeBtn) return;

  closeBtn.addEventListener('click', closeProjectModal);
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeProjectModal();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !modal.hidden) closeProjectModal();
  });
}

/* Contact Form & Copy Email */
function initContactForm() {
  const form = document.getElementById('contactForm');
  const successState = document.getElementById('formSuccessState');
  const messageInput = document.getElementById('clientMessage');
  const charCount = document.getElementById('charCount');
  const sendFormWaBtn = document.getElementById('sendFormWaBtn');
  const copyEmailBtn = document.getElementById('copyEmailBtn');
  const sendAnotherBtn = document.getElementById('sendAnotherBtn');
  const copySummaryBtn = document.getElementById('copySummaryBtn');

  let lastSummary = '';

  if (copyEmailBtn) {
    copyEmailBtn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(SITE_CONFIG.email);
        showToast('Alamat email berhasil disalin.');
      } catch (e) {
        showToast(`Email: ${SITE_CONFIG.email}`);
      }
    });
  }

  if (messageInput && charCount) {
    const updateCount = () => {
      charCount.textContent = `${messageInput.value.length} / 1000`;
    };
    updateCount();
    messageInput.addEventListener('input', updateCount);
  }

  if (!form) return;

  const fields = {
    name: {
      input: document.getElementById('clientName'),
      error: document.getElementById('errorName')
    },
    email: {
      input: document.getElementById('clientEmail'),
      error: document.getElementById('errorEmail')
    },
    phone: {
      input: document.getElementById('clientPhone'),
      error: document.getElementById('errorPhone')
    },
    service: {
      input: document.getElementById('projectType'),
      error: document.getElementById('errorService')
    },
    budget: {
      input: document.getElementById('projectBudget'),
      error: null
    },
    message: {
      input: messageInput,
      error: document.getElementById('errorMessage')
    }
  };

  function setError(key, msg) {
    const field = fields[key];
    if (!field || !field.input) return;
    const group = field.input.closest('.form-group');
    if (group) group.classList.toggle('has-error', Boolean(msg));
    if (field.error) field.error.textContent = msg || '';
  }

  function clearAllErrors() {
    Object.keys(fields).forEach((k) => setError(k, ''));
  }

  function getFormData() {
    return {
      name: fields.name.input.value.trim(),
      email: fields.email.input.value.trim(),
      phone: fields.phone.input.value.trim(),
      service: fields.service.input.value.trim(),
      budget: fields.budget.input.value.trim(),
      message: fields.message.input.value.trim()
    };
  }

  function validate(data, requireAll = true) {
    clearAllErrors();
    let valid = true;

    if (!data.name || data.name.length < 2) {
      setError('name', 'Mohon isi nama lengkap Anda (minimal 2 karakter).');
      valid = false;
    }

    if (requireAll) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!data.email || !emailRegex.test(data.email)) {
        setError('email', 'Masukkan alamat email yang valid.');
        valid = false;
      }

      if (!data.service) {
        setError('service', 'Pilih jenis layanan yang dibutuhkan.');
        valid = false;
      }
    }

    if (data.phone && !/^[\d+\s()-]{8,20}$/.test(data.phone)) {
      setError('phone', 'Format nomor WhatsApp tidak valid.');
      valid = false;
    }

    if (!data.message || data.message.length < 10) {
      setError('message', 'Ceritakan sedikit detail pesan Anda (minimal 10 karakter).');
      valid = false;
    }

    return valid;
  }

  function formatSummary(data) {
    const lines = [
      `Halo ${SITE_CONFIG.teamName}, saya ingin berdiskusi tentang proyek baru:`,
      '',
      `Nama: ${data.name}`,
      data.email ? `Email: ${data.email}` : null,
      data.phone ? `WhatsApp: ${data.phone}` : null,
      data.service ? `Layanan: ${data.service}` : null,
      data.budget ? `Estimasi Budget: ${data.budget}` : null,
      '',
      `Detail Pesan:`,
      data.message
    ];
    return lines.filter((line) => line !== null).join('\n');
  }

  // Clear error dynamically as user types
  Object.keys(fields).forEach((key) => {
    const input = fields[key].input;
    if (!input) return;
    const evt = input.tagName === 'SELECT' ? 'change' : 'input';
    input.addEventListener(evt, () => setError(key, ''));
  });

  // Direct Send via WhatsApp button
  if (sendFormWaBtn) {
    sendFormWaBtn.addEventListener('click', () => {
      const data = getFormData();
      if (!validate(data, false)) {
        showToast('Lengkapi nama dan pesan Anda terlebih dahulu.');
        return;
      }
      const url = buildWhatsAppUrl(formatSummary(data));
      window.open(url, '_blank', 'noopener,noreferrer');
      showToast('Membuka WhatsApp dengan pesan Anda...');
    });
  }

  // Submit Contact Form
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const data = getFormData();
    if (!validate(data, true)) {
      showToast('Mohon periksa kembali kolom yang belum lengkap.');
      return;
    }

    const submitBtn = document.getElementById('submitBtn');
    const labelEl = submitBtn.querySelector('.btn-label');
    submitBtn.disabled = true;
    if (labelEl) labelEl.textContent = 'Mengirim...';

    const summary = formatSummary(data);
    lastSummary = summary;

    try {
      if (SITE_CONFIG.formEndpoint) {
        const res = await fetch(SITE_CONFIG.formEndpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify(data)
        });
        if (!res.ok) throw new Error('Gagal mengirim ke server.');
      } else {
        // Simulasi singkat agar UX halus + simpan lokal sebagai arsip klien
        await new Promise((resolve) => setTimeout(resolve, 450));
        try {
          const prev = JSON.parse(localStorage.getItem('protofino-inquiries') || '[]');
          prev.push({ ...data, sentAt: new Date().toISOString() });
          localStorage.setItem('protofino-inquiries', JSON.stringify(prev.slice(-10)));
        } catch (err) {}
      }

      document.getElementById('successName').textContent = data.name;
      document.getElementById('successSummary').textContent = summary;
      document.getElementById('successWaBtn').href = buildWhatsAppUrl(summary);

      form.hidden = true;
      successState.hidden = false;
      showToast('Pesan Anda berhasil terkirim!');
    } catch (err) {
      showToast('Gagal mengirim formulir. Coba gunakan tombol WhatsApp.');
    } finally {
      submitBtn.disabled = false;
      if (labelEl) labelEl.textContent = 'Kirim Pesan';
    }
  });

  if (copySummaryBtn) {
    copySummaryBtn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(lastSummary);
        showToast('Ringkasan pesan berhasil disalin.');
      } catch (e) {
        showToast('Tidak dapat menyalin otomatis.');
      }
    });
  }

  if (sendAnotherBtn) {
    sendAnotherBtn.addEventListener('click', () => {
      form.reset();
      if (charCount) charCount.textContent = '0 / 1000';
      clearAllErrors();
      successState.hidden = true;
      form.hidden = false;
      fields.name.input.focus();
    });
  }
}

/* Scroll Reveal */
function initScrollReveal() {
  const reveals = document.querySelectorAll('.reveal');
  if (!('IntersectionObserver' in window)) {
    reveals.forEach((el) => el.classList.add('is-visible'));
    return;
  }

  const observer = new IntersectionObserver(
    (entries, obs) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          obs.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.1, rootMargin: '0px 0px -40px 0px' }
  );

  reveals.forEach((el) => observer.observe(el));
}

/* Boot */
document.addEventListener('DOMContentLoaded', () => {
  hydrateConfig();
  initThemeToggle();
  initNavigation();
  renderProjects();
  initModal();
  initContactForm();
  initScrollReveal();
});
