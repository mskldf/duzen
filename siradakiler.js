/* Sıradakiler (#siradakiler): bitmemiş projeler Havuz 2027 sırasıyla; büyüklük, dönem, sıradaki adım ve bağımlılıklar.
   Bağımlılık başka bir projenin adıysa o projeye bağlanır ("önce bu bitmeli"); bekleyen proje de "sonra" diye gösterilir.
   Alttaki kutu aklına gelen proje fikrini Gelen kutusuna "Proje fikri" olarak yazar; koç Pazar günü değerlendirir. */
(window.DuzenModuller = window.DuzenModuller || []).push(function (D) {
  'use strict';
  const L = D.L, esc = D.esc;
  const ACIK = ['devam', 'planlandi', 'baslanmadi'];
  const FILTRELER = [['', 'Tümü'], ['bilgisayar', 'Bilgisayar'], ['atolye', 'Atölye ve fiziksel']];
  const kucuk = s => String(s || '').toLocaleLowerCase('tr').trim();
  const ilkKelime = s => kucuk(s).split(/[\s:(]+/)[0];

  // Serbest metin bağımlılığı bir projeye benziyorsa onu bul (tam ad, biri ötekini içeriyor ya da ilk kelime aynı)
  function projeBul(dep, pler, kendi) {
    const d = kucuk(dep);
    if (!d || /^alım\b/.test(d)) return null;
    const adaylar = pler.filter(p => p.slug !== kendi.slug);
    const ad = p => kucuk(p.meta.baslik || p.slug);
    return adaylar.find(p => ad(p) === d) ||
      adaylar.find(p => d.includes(ad(p)) || ad(p).includes(d)) ||
      adaylar.find(p => ilkKelime(dep).length >= 5 && ilkKelime(dep) === ilkKelime(p.meta.baslik));
  }

  function bagliliklar(pler) {
    const once = {}, sonra = {};
    for (const p of pler) {
      once[p.slug] = (p.meta.bagimlilik || []).map(dep => ({ dep, p: projeBul(dep, pler, p) }));
      for (const b of once[p.slug]) if (b.p) (sonra[b.p.slug] = sonra[b.p.slug] || []).push(p);
    }
    return { once, sonra };
  }

  function fikirler() {
    return Object.keys(D.durum.dosyalar).filter(y => /^gelen\/\d{4}-\d{2}\.jsonl$/.test(y)).sort()
      .flatMap(y => L.jsonlOku(D.metin(y))).filter(o => o.nereye === 'fikir' && !o.islendi);
  }

  const durumIsareti = d => '<span class="durum durum-' + esc(d) + '"><i></i>' + esc(L.DURUM_ADI[d] || d) + '</span>';
  const projeBag = p => '<a href="#defter/' + esc(p.slug) + '">' + esc(p.meta.baslik || p.slug) + '</a>';

  function kart(p, bag, birim) {
    const m = p.meta;
    const once = bag.once[p.slug] || [], sonra = (bag.sonra[p.slug] || []).filter(x => x.meta.durum !== 'bitti');
    const bekledigi = once.filter(b => b.p && b.p.meta.durum !== 'bitti');
    const kosullar = once.filter(b => !b.p);
    const u = birim[m.buyukluk];
    const bilgi = [m.donem, m.kulvar].filter(Boolean).map(esc).join(' · ');
    return '<li class="sira-kart' + (bekledigi.length ? ' kilitli' : '') + (m.durum === 'devam' ? ' suruyor' : '') + '">' +
      '<span class="sira-no sayi" aria-label="Sıra ' + esc(m.sira) + '">' + esc(m.sira ?? '–') + '</span>' +
      '<div class="sira-govde">' +
        '<div class="satir-ust"><a class="sira-baslik" href="#defter/' + esc(p.slug) + '">' + esc(m.baslik || p.slug) + '</a>' + durumIsareti(m.durum) + '</div>' +
        '<div class="sira-etiketler">' +
          (m.buyukluk ? '<span class="sira-boy boy-' + esc(m.buyukluk) + '">' + esc(m.buyukluk) + (u ? ' · ' + u + ' birim' : '') + '</span>' : '') +
          (bilgi ? '<span class="sira-bilgi">' + bilgi + '</span>' : '<span class="sira-bilgi">Dönem yok</span>') +
        '</div>' +
        (p.sirada ? '<p class="sira-adim"><span>Sıradaki adım</span> ' + esc(p.sirada) + '</p>' : '') +
        (bekledigi.length ? '<p class="sira-bag once"><span>Önce bitmeli</span> ' + bekledigi.map(b => projeBag(b.p)).join(', ') + '</p>' : '') +
        (sonra.length ? '<p class="sira-bag sonra"><span>Sonra</span> ' + sonra.map(projeBag).join(', ') + '</p>' : '') +
        (kosullar.length ? '<p class="sira-bag kosul"><span>Gerekenler</span> ' + kosullar.map(b => esc(b.dep)).join(', ') + '</p>' : '') +
      '</div></li>';
  }

  function gorunum(arg) {
    const tum = D.projeler();
    const hv = D.havuz();
    const birim = (hv && hv.meta && hv.meta.birim) || L.BIRIM;
    const bag = bagliliklar(tum);
    const filtre = FILTRELER.some(f => f[0] === arg) ? arg : '';
    const uyar = p => !filtre || (filtre === 'bilgisayar' ? p.meta.tur === 'bilgisayar' : p.meta.tur !== 'bilgisayar');
    const acik = tum.filter(p => ACIK.includes(p.meta.durum) && uyar(p));
    const rafta = tum.filter(p => p.meta.durum === 'rafta' && uyar(p));

    const kalanBirim = tum.filter(p => ACIK.includes(p.meta.durum) || p.meta.durum === 'rafta').reduce((t, p) => t + (birim[p.meta.buyukluk] || 0), 0);
    const h = hv ? L.hiz(tum, hv.meta, new Date()) : null;
    const gerek = h && h.kalanHafta ? (h.toplam - h.biten) / h.kalanHafta : null;
    const ozet = '<p class="not">' + acik.length + ' proje sırada' + (filtre ? '' : ', ' + kalanBirim + ' birim kaldı' +
      (gerek ? '; Ekim 2027\'ye yetişmek için haftada ~' + gerek.toLocaleString('tr-TR', { maximumFractionDigits: 1 }) + ' birim' : '')) +
      '. Sıra ve dönem esnek; takası koç önerir.</p>';

    const fk = fikirler();
    const fikirKarti = '<form class="kart" id="fikirForm"><h2>Aklına bir proje mi geldi?</h2>' +
      '<p class="not">Yaz, Gelen kutusuna "Proje fikri" olarak düşer. Telefonda bir linki Paylaş → Düzen ile atarken de "Proje fikri"ni seçebilirsin. Pazar günü koç havuza alıp almamayı önerir.</p>' +
      '<label class="alan">Fikir<textarea name="metin" rows="2" placeholder="Ne, neden, kabaca ne gerekir"></textarea></label>' +
      '<div class="dialog-alt">' + (fk.length ? '<a class="metin-dugme" href="#gelen">Bekleyen ' + fk.length + ' fikir</a>' : '') +
      '<button type="submit" class="dugme">Fikri ekle</button></div></form>';

    return '<article class="siradakiler">' +
      '<header class="bolum-bas"><h1>Sıradakiler</h1><a class="sekme-bag" href="#defter/havuz">Havuz 2027</a></header>' + ozet +
      '<div class="cipler sira-filtre">' + FILTRELER.map(([k, ad]) =>
        '<a class="cip' + (k === filtre ? ' secili' : '') + '" href="#siradakiler' + (k ? '/' + k : '') + '">' + esc(ad) + '</a>').join('') + '</div>' +
      (acik.length ? '<ol class="sira-liste">' + acik.map(p => kart(p, bag, birim)).join('') + '</ol>' : '<p class="not">Sırada proje yok.</p>') +
      (rafta.length ? '<details class="sira-rafta"><summary>Rafta (' + rafta.length + ')</summary><ol class="sira-liste">' + rafta.map(p => kart(p, bag, birim)).join('') + '</ol></details>' : '') +
      fikirKarti + '</article>';
  }

  D.gorunum('siradakiler', gorunum, 'defter');
  D.panel({ ad: 'Sıradakiler', href: '#siradakiler', ikon: 'sira', aciklama: 'Havuz 2027 sırası, büyüklük, bağımlılıklar, fikir ekle', sira: 1 });

  document.addEventListener('submit', e => {
    const f = e.target;
    if (f.id !== 'fikirForm') return;
    e.preventDefault();
    const metin = String(new FormData(f).get('metin') || '').trim();
    if (!metin) { D.tost('Önce fikri yaz', true); return; }
    if (!D.gelenEkle) { D.tost('Gelen kutusu yüklenmedi', true); return; }
    D.islemle(f.querySelector('[type=submit]'), () => D.gelenEkle({ tur: 'metin', metin, nereye: 'fikir' }), 'Fikir Gelen kutusuna eklendi');
  });
});
