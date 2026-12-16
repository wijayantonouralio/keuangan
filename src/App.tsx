export default function App() {
  return (
    <main className="app-shell">
      <header className="page-heading">
        <div>
          <p className="eyebrow">KEUANGAN PRIBADI</p>
          <h1>Catatan Keuangan</h1>
          <p className="page-intro">
            Satu tempat sederhana untuk melihat ke mana uangmu pergi.
          </p>
        </div>
      </header>
      <section className="empty-card" aria-live="polite">
        <p className="eyebrow">VERSI PERTAMA</p>
        <h2>Ringkasan bulananmu akan muncul di sini</h2>
        <p>Tambahkan pemasukan atau pengeluaran untuk mulai mencatat.</p>
      </section>
    </main>
  );
}
