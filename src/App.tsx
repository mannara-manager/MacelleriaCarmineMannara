import './App.css'
import { useEffect, useMemo, useState } from 'react' 

type Unit = 'kg' | 'pz' | 'conf' | 'vaschetta'

type Product = {
  id: number
  name: string
  category: string
  unit: Unit
  price: number
  stock: number
  minStock: number
}

type OrderItem = Product & {
  quantity: number
}

type Order = {
  id: number
  customer: string
  phone: string
  type: string
  delivery: string
  address: string
  date: string
  time: string
  notes: string
  items: OrderItem[]
  total: number
  status: string
}

type Settings = {
  businessName: string
  lowStockAlert: number
}

const initialProducts: Product[] = [
  { id: 1, name: 'Bistecca di manzo', category: 'Manzo', unit: 'kg', price: 22, stock: 25, minStock: 5 },
  { id: 2, name: 'Macinato di manzo', category: 'Manzo', unit: 'kg', price: 15, stock: 15, minStock: 4 },
  { id: 3, name: 'Salsiccia', category: 'Suino', unit: 'kg', price: 12, stock: 20, minStock: 5 },
  { id: 4, name: 'Hamburger', category: 'Preparati', unit: 'pz', price: 2.5, stock: 50, minStock: 10 },
  { id: 5, name: 'Pollo', category: 'Pollame', unit: 'kg', price: 9, stock: 20, minStock: 5 },
  { id: 6, name: 'Box Famiglia', category: 'Box', unit: 'conf', price: 35, stock: 10, minStock: 2 },
  { id: 7, name: 'Vaschetta mista', category: 'Preparati', unit: 'vaschetta', price: 15, stock: 15, minStock: 3 },
]

const initialSettings: Settings = {
  businessName: 'MANNARA MANAGER',
  lowStockAlert: 5,
}

function readStorage<T>(key: string, fallback: T): T {
  try {
    const value = localStorage.getItem(key)
    return value ? JSON.parse(value) as T : fallback
  } catch {
    return fallback
  }
}

function App() {
  const [page, setPage] = useState('Dashboard')

  const [menuOpen, setMenuOpen] = useState(false)
  const [products, setProducts] = useState<Product[]>(
    () => readStorage('mannara-products', initialProducts)
  )

  const [orders, setOrders] = useState<Order[]>(
    () => readStorage('mannara-orders', [])
  )

  const [settings, setSettings] = useState<Settings>(
    () => readStorage('mannara-settings', initialSettings)
  )

  const [customer, setCustomer] = useState('')
  const [phone, setPhone] = useState('')
  const [type, setType] = useState('Prenotazione anticipata')
  const [delivery, setDelivery] = useState('Ritiro in macelleria')
  const [address, setAddress] = useState('')
  const [date, setDate] = useState('')
  const [time, setTime] = useState('')
  const [notes, setNotes] = useState('')
  const [selected, setSelected] = useState('')
  const [quantity, setQuantity] = useState('1')
  const [items, setItems] = useState<OrderItem[]>([])
  const [filter, setFilter] = useState('Tutti')
  const [search, setSearch] = useState('')

  const [productName, setProductName] = useState('')
  const [productCategory, setProductCategory] = useState('Manzo')
  const [productUnit, setProductUnit] = useState<Unit>('kg')
  const [productPrice, setProductPrice] = useState('')
  const [productStock, setProductStock] = useState('')
  const [productMinStock, setProductMinStock] = useState('5')
  const [editingProduct, setEditingProduct] = useState<number | null>(null)
  const [productSearch, setProductSearch] = useState('')

  const [editingStock, setEditingStock] = useState<number | null>(null)
  const [stockValue, setStockValue] = useState('')

  const [editingOrder, setEditingOrder] = useState<number | null>(null)

  useEffect(() => {
    localStorage.setItem('mannara-products', JSON.stringify(products))
  }, [products])

  useEffect(() => {
    localStorage.setItem('mannara-orders', JSON.stringify(orders))
  }, [orders])

  useEffect(() => {
    localStorage.setItem('mannara-settings', JSON.stringify(settings))
  }, [settings])

  const total = items.reduce(
    (sum, item) => sum + item.price * item.quantity, 0
  )

  const completedOrders = orders.filter(o => o.status === 'Completato')

  const revenue = completedOrders.reduce(
    (sum, order) => sum + order.total, 0
  )

  const clients = useMemo(() => {
    const map = new Map<string, { name: string; phone: string; orders: number; spent: number }>()

    orders.forEach(order => {
      const key = order.phone.trim() || order.customer.trim().toLowerCase()
      const previous = map.get(key)

      if (previous) {
        previous.orders += 1
        previous.spent += order.total
        if (!previous.phone && order.phone) previous.phone = order.phone
      } else {
        map.set(key, {
          name: order.customer,
          phone: order.phone,
          orders: 1,
          spent: order.total,
        })
      }
    })

    return Array.from(map.values())
  }, [orders])

  const lowStockProducts = products.filter(
    p => p.stock <= Math.max(settings.lowStockAlert, p.minStock)
  )

  const formatMoney = (value: number) =>
    value.toLocaleString('it-IT', {
      style: 'currency',
      currency: 'EUR',
    })

  const formatQuantity = (value: number) =>
    Number(value.toFixed(3)).toLocaleString('it-IT')

  const unitLabel = (unit: Unit) => {
    switch (unit) {
      case 'kg': return 'kg'
      case 'pz': return 'pezzi'
      case 'conf': return 'confezioni'
      case 'vaschetta': return 'vaschette'
    }
  }

  const resetOrderForm = () => {
    setCustomer('')
    setPhone('')
    setType('Prenotazione anticipata')
    setDelivery('Ritiro in macelleria')
    setAddress('')
    setDate('')
    setTime('')
    setNotes('')
    setSelected(products[0] ? String(products[0].id) : '')
    setQuantity('1')
    setItems([])
    setEditingOrder(null)
  }

  const startNewOrder = () => {
    resetOrderForm()
    setPage('Nuova ordinazione')
  }

  const addItem = () => {
    const product = products.find(p => p.id === Number(selected))
    const amount = Number(quantity.replace(',', '.'))

    if (!product) {
      alert('Seleziona un prodotto.')
      return
    }

    if (!Number.isFinite(amount) || amount <= 0) {
      alert('Inserisci una quantità valida.')
      return
    }

    if (product.unit !== 'kg' && !Number.isInteger(amount)) {
      alert('Per questo prodotto inserisci una quantità intera.')
      return
    }

    setItems(old => {
      const existing = old.find(item => item.id === product.id)

      if (existing) {
        return old.map(item =>
          item.id === product.id
            ? { ...item, quantity: item.quantity + amount }
            : item
        )
      }

      return [...old, { ...product, quantity: amount }]
    })

    setQuantity('1')
  }

  const removeItem = (index: number) => {
    setItems(old => old.filter((_, i) => i !== index))
  }

  const saveOrder = () => {
    if (!customer.trim() || items.length === 0) {
      alert('Inserisci il cliente e almeno un prodotto.')
      return
    }

    if (delivery === 'Consegna a domicilio' && !address.trim()) {
      alert('Inserisci l’indirizzo di consegna.')
      return
    }

    if (type === 'Prenotazione anticipata' && (!date || !time)) {
      alert('Inserisci data e orario della prenotazione.')
      return
    }

    const now = new Date()

    const newOrder: Order = {
      id: editingOrder ?? Date.now(),
      customer: customer.trim(),
      phone: phone.trim(),
      type,
      delivery,
      address: address.trim(),
      date: type === 'Vendita al banco'
        ? now.toLocaleDateString('it-IT')
        : date,
      time: type === 'Vendita al banco'
        ? now.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })
        : time,
      notes: notes.trim(),
      items,
      total,
      status: editingOrder
        ? orders.find(o => o.id === editingOrder)?.status || 'Da preparare'
        : 'Da preparare',
    }

    if (editingOrder !== null) {
      setOrders(old => old.map(o => o.id === editingOrder ? newOrder : o))
      alert('Ordinazione modificata correttamente!')
    } else {
      setOrders(old => [newOrder, ...old])
      alert('Ordinazione registrata correttamente!')
    }

    resetOrderForm()
    setPage('Ordinazioni')
  }

  const editOrder = (order: Order) => {
    setEditingOrder(order.id)
    setCustomer(order.customer)
    setPhone(order.phone)
    setType(order.type)
    setDelivery(order.delivery)
    setAddress(order.address)
    setDate(order.date)
    setTime(order.time)
    setNotes(order.notes)
    setItems(order.items)
    setPage('Nuova ordinazione')
  }

  const changeStatus = (id: number, status: string) => {
    setOrders(old => old.map(o => o.id === id ? { ...o, status } : o))
  }

  const deleteOrder = (id: number) => {
    if (confirm('Vuoi eliminare questa ordinazione?')) {
      setOrders(old => old.filter(o => o.id !== id))
    }
  }

  const saveProduct = () => {
    const price = Number(productPrice.replace(',', '.'))
    const stock = Number(productStock.replace(',', '.'))
    const minStock = Number(productMinStock.replace(',', '.'))

    if (!productName.trim() || !Number.isFinite(price) || price < 0) {
      alert('Inserisci un nome e un prezzo valido.')
      return
    }

    if (!Number.isFinite(stock) || stock < 0 || !Number.isFinite(minStock) || minStock < 0) {
      alert('Inserisci quantità di magazzino valide.')
      return
    }

    if (productUnit !== 'kg' && (!Number.isInteger(stock) || !Number.isInteger(minStock))) {
      alert('Per le unità non vendute a peso inserisci quantità intere.')
      return
    }

    if (editingProduct !== null) {
      setProducts(old => old.map(p => p.id === editingProduct
        ? {
            ...p,
            name: productName.trim(),
            category: productCategory,
            unit: productUnit,
            price,
            stock,
            minStock,
          }
        : p
      ))
    } else {
      setProducts(old => [...old, {
        id: Date.now(),
        name: productName.trim(),
        category: productCategory,
        unit: productUnit,
        price,
        stock,
        minStock,
      }])
    }

    resetProductForm()
    alert('Prodotto salvato correttamente.')
  }

  const resetProductForm = () => {
    setProductName('')
    setProductCategory('Manzo')
    setProductUnit('kg')
    setProductPrice('')
    setProductStock('')
    setProductMinStock('5')
    setEditingProduct(null)
  }

  const startEditProduct = (product: Product) => {
    setEditingProduct(product.id)
    setProductName(product.name)
    setProductCategory(product.category)
    setProductUnit(product.unit)
    setProductPrice(String(product.price))
    setProductStock(String(product.stock))
    setProductMinStock(String(product.minStock))
    setPage('Prodotti')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const deleteProduct = (id: number) => {
    if (confirm('Vuoi eliminare questo prodotto dal catalogo?')) {
      setProducts(old => old.filter(p => p.id !== id))
    }
  }

  const saveStock = (id: number) => {
    const amount = Number(stockValue.replace(',', '.'))

    if (!Number.isFinite(amount) || amount < 0) {
      alert('Inserisci una quantità valida.')
      return
    }

    const product = products.find(p => p.id === id)

    if (product && product.unit !== 'kg' && !Number.isInteger(amount)) {
      alert('Per questo prodotto inserisci una quantità intera.')
      return
    }

    setProducts(old => old.map(p => p.id === id ? { ...p, stock: amount } : p))
    setEditingStock(null)
    setStockValue('')
  }

  const visibleOrders = orders.filter(order => {
    const matchesStatus = filter === 'Tutti' || order.status === filter
    const term = search.toLowerCase()

    const matchesSearch =
      order.customer.toLowerCase().includes(term) ||
      order.phone.toLowerCase().includes(term) ||
      String(order.id).includes(term)

    return matchesStatus && matchesSearch
  })

  const visibleProducts = products.filter(p =>
    p.name.toLowerCase().includes(productSearch.toLowerCase()) ||
    p.category.toLowerCase().includes(productSearch.toLowerCase())
  )

  const exportData = () => {
    const data = {
      products,
      orders,
      settings,
      exportedAt: new Date().toISOString(),
    }

    const blob = new Blob([JSON.stringify(data, null, 2)], {
      type: 'application/json',
    })

    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'mannara-manager-backup.json'
    link.click()
    URL.revokeObjectURL(url)
  }

  const importData = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    const reader = new FileReader()

    reader.onload = () => {
      try {
        const data = JSON.parse(String(reader.result))

        if (!Array.isArray(data.products) || !Array.isArray(data.orders)) {
          throw new Error('File non valido')
        }

        if (!confirm('Importare i dati? I dati attuali verranno sostituiti.')) return

        setProducts(data.products)
        setOrders(data.orders)

        if (data.settings) setSettings(data.settings)

        alert('Backup importato correttamente.')
      } catch {
        alert('Impossibile importare il file. Controlla che sia un backup Mannara Manager.')
      }

      event.target.value = ''
    }

    reader.readAsText(file)
  }

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">
          MANNARA <span>MANAGER</span>
        </div>
        <p className="subtitle">GESTIONALE MACELLERIA</p>

        <button
  className="mobile-menu-toggle"
  onClick={() => setMenuOpen(!menuOpen)}
>
  ☰ MENU
  <span>{menuOpen ? '−' : '+'}</span>
</button>

<nav className={menuOpen ? 'mobile-nav open' : 'mobile-nav'}>
          {[
            'Dashboard',
            'Nuova ordinazione',
            'Ordinazioni',
            'Prodotti',
            'Clienti',
            'Magazzino',
            'Statistiche',
            'Impostazioni',
          ].map(p => (
            <button
              key={p}
              className={page === p ? 'nav-item active' : 'nav-item'}
              onClick={() => {
  setMenuOpen(false)
  p === 'Nuova ordinazione' ? startNewOrder() : setPage(p)
}}
            >
              <span className="nav-icon">
                {{
                  Dashboard: '▦',
                  'Nuova ordinazione': '+',
                  Ordinazioni: '▤',
                  Prodotti: '🥩',
                  Clienti: '♙',
                  Magazzino: '▣',
                  Statistiche: '▥',
                  Impostazioni: '⚙',
                }[p]}
              </span>
              {p}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          {settings.businessName} · 2.0
        </div>
      </aside>

      <main className="main">
        <header>
          <div>
            <p className="subtitle">GESTIONE ATTIVITÀ</p>
            <h1>{page}</h1>
          </div>
          <div className="date">{settings.businessName} • MANAGEMENT</div>
        </header>

        {page === 'Dashboard' && (
          <>
            <section className="welcome">
              <p>BENVENUTO IN MANNARA MANAGER</p>
              <h2>Il controllo della tua macelleria.</h2>
              <span>Gestisci ordinazioni, prodotti e clienti da un unico posto.</span>
            </section>

            <section className="stats">
              <div className="stat">
                <p>ORDINAZIONI TOTALI</p>
                <h2>{orders.length}</h2>
              </div>
              <div className="stat">
                <p>DA PREPARARE</p>
                <h2>{orders.filter(o => o.status === 'Da preparare').length}</h2>
              </div>
              <div className="stat">
                <p>CLIENTI</p>
                <h2>{clients.length}</h2>
              </div>
              <div className="stat">
                <p>INCASSI COMPLETATI</p>
                <h2>{formatMoney(revenue)}</h2>
              </div>
            </section>

            <section className="content">
              <div className="section-heading">
                <h2>Accesso rapido</h2>
                <span className="muted">{new Date().toLocaleDateString('it-IT')}</span>
              </div>

              <div className="actions">
                <button onClick={startNewOrder}>+ Nuova ordinazione</button>
                <button onClick={() => setPage('Ordinazioni')}>Visualizza ordinazioni</button>
                <button onClick={() => setPage('Prodotti')}>Gestisci prodotti</button>
              </div>
            </section>

            <section className="content">
              <div className="section-heading">
                <h2>Ultime ordinazioni</h2>
                <button className="secondary" onClick={() => setPage('Ordinazioni')}>Vedi tutte</button>
              </div>

              {orders.slice(0, 5).map(order => (
                <div className="order-card" key={order.id}>
                  <div className="section-heading">
                    <strong>{order.customer}</strong>
                    <strong>{formatMoney(order.total)}</strong>
                  </div>
                  <span className="muted">{order.date} · {order.time} · {order.status}</span>
                </div>
              ))}

              {orders.length === 0 && <p className="muted">Ancora nessuna ordinazione registrata.</p>}
            </section>

            {lowStockProducts.length > 0 && (
              <section className="content">
                <h2>Attenzione: scorte basse</h2>
                {lowStockProducts.map(p => (
                  <p key={p.id} className="warning-text">
                    {p.name}: {formatQuantity(p.stock)} {unitLabel(p.unit)} disponibili
                  </p>
                ))}
                <button onClick={() => setPage('Magazzino')}>Apri magazzino</button>
              </section>
            )}
          </>
        )}

        {page === 'Nuova ordinazione' && (
          <section className="form-card">
            <h2>{editingOrder ? 'Modifica ordinazione' : 'Nuova ordinazione'}</h2>
            <p className="muted">Inserisci i dati del cliente e i prodotti richiesti.</p>

            <h3>01 · Dati cliente</h3>
            <div className="form-grid">
              <label>Nome cliente
                <input value={customer} onChange={e => setCustomer(e.target.value)} placeholder="Nome e cognome" />
              </label>
              <label>Telefono
                <input value={phone} onChange={e => setPhone(e.target.value)} placeholder="Numero di telefono" />
              </label>
            </div>

            <h3>02 · Tipo di vendita e consegna</h3>
            <div className="form-grid">
              <label>Modalità di vendita
                <select value={type} onChange={e => setType(e.target.value)}>
                  <option>Prenotazione anticipata</option>
                  <option>Vendita al banco</option>
                </select>
              </label>

              <label>Modalità di consegna
                <select value={delivery} onChange={e => setDelivery(e.target.value)}>
                  <option>Ritiro in macelleria</option>
                  <option>Consegna a domicilio</option>
                </select>
              </label>
            </div>

            {delivery === 'Consegna a domicilio' && (
              <label>Indirizzo di consegna
                <input value={address} onChange={e => setAddress(e.target.value)} placeholder="Via, numero civico, città" />
              </label>
            )}

            {type === 'Prenotazione anticipata' && (
              <div className="form-grid">
                <label>Data ritiro/consegna
                  <input type="date" value={date} onChange={e => setDate(e.target.value)} />
                </label>
                <label>Orario
                  <input type="time" value={time} onChange={e => setTime(e.target.value)} />
                </label>
              </div>
            )}

            <h3>03 · Prodotti ordinati</h3>
            {products.length === 0 ? (
              <p className="warning-text">Non ci sono prodotti. Aggiungili prima dal catalogo.</p>
            ) : (
              <div className="product-picker">
                <label>Prodotto
                  <select value={selected || String(products[0].id)} onChange={e => setSelected(e.target.value)}>
                    {products.map(p => (
                      <option key={p.id} value={p.id}>
                        {p.name} · {formatMoney(p.price)}/{unitLabel(p.unit)}
                      </option>
                    ))}
                  </select>
                </label>

                <label>Quantità
                  <input
                    type="number"
                    min="0.001"
                    step="0.001"
                    value={quantity}
                    onChange={e => setQuantity(e.target.value)}
                  />
                </label>

                <button onClick={addItem}>+ Aggiungi</button>
              </div>
            )}

            <p className="muted">
              Per i prodotti a peso inserisci i kg: 0,250 corrisponde a 250 grammi.
              Per pezzi, confezioni e vaschette inserisci quantità intere.
            </p>

            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Prodotto</th>
                    <th>Quantità</th>
                    <th>Prezzo unitario</th>
                    <th>Totale</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((item, i) => (
                    <tr key={`${item.id}-${i}`}>
                      <td>{item.name}</td>
                      <td>{formatQuantity(item.quantity)} {unitLabel(item.unit)}</td>
                      <td>{formatMoney(item.price)}</td>
                      <td>{formatMoney(item.price * item.quantity)}</td>
                      <td><button className="danger small" onClick={() => removeItem(i)}>×</button></td>
                    </tr>
                  ))}
                  {items.length === 0 && (
                    <tr><td colSpan={5}>Nessun prodotto aggiunto.</td></tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="total-box">
              <span>TOTALE ORDINAZIONE</span>
              <strong>{formatMoney(total)}</strong>
            </div>

            <h3>04 · Note</h3>
            <textarea value={notes} onChange={e => setNotes(e.target.value)} placeholder="Taglio della carne, preferenze, richieste particolari..." />

            <div className="actions">
              <button className="save-button" onClick={saveOrder}>
                {editingOrder ? 'SALVA MODIFICHE' : 'REGISTRA ORDINAZIONE'}
              </button>
              <button className="secondary" onClick={() => {
                resetOrderForm()
                setPage('Ordinazioni')
              }}>Annulla</button>
            </div>
          </section>
        )}

        {page === 'Ordinazioni' && (
          <section className="content">
            <div className="section-heading">
              <h2>Archivio ordinazioni</h2>
              <button onClick={startNewOrder}>+ Nuovo ordine</button>
            </div>

            <div className="form-grid">
              <label>Cerca ordinazione
                <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Nome, telefono o numero ordine" />
              </label>
              <label>Filtra per stato
                <select value={filter} onChange={e => setFilter(e.target.value)}>
                  <option>Tutti</option>
                  <option>Da preparare</option>
                  <option>In preparazione</option>
                  <option>Pronto</option>
                  <option>Completato</option>
                </select>
              </label>
            </div>

            {visibleOrders.map(order => (
              <div className="order-card" key={order.id}>
                <div className="section-heading">
                  <div>
                    <h3>{order.customer}</h3>
                    <span className="muted">
                      Ordine #{String(order.id).slice(-6)} · {order.date} · {order.time}
                    </span>
                  </div>
                  <strong>{formatMoney(order.total)}</strong>
                </div>

                <p>{order.phone || 'Telefono non inserito'}</p>
                <p>{order.type} · {order.delivery}</p>
                {order.address && <p>Indirizzo: {order.address}</p>}

                <div className="order-items">
                  {order.items.map((item, i) => (
                    <p key={i}>
                      {item.name} — {formatQuantity(item.quantity)} {unitLabel(item.unit)}
                    </p>
                  ))}
                </div>

                {order.notes && <p>Note: {order.notes}</p>}

                <div className="order-actions">
                  <label>Stato
                    <select value={order.status} onChange={e => changeStatus(order.id, e.target.value)}>
                      <option>Da preparare</option>
                      <option>In preparazione</option>
                      <option>Pronto</option>
                      <option>Completato</option>
                    </select>
                  </label>
                  <button className="secondary" onClick={() => editOrder(order)}>Modifica</button>
                  <button className="danger" onClick={() => deleteOrder(order.id)}>Elimina</button>
                </div>
              </div>
            ))}

            {visibleOrders.length === 0 && <p className="muted">Nessuna ordinazione trovata.</p>}
          </section>
        )}

        {page === 'Prodotti' && (
          <section className="content">
            <h2>Catalogo prodotti</h2>
            <p className="muted">Aggiungi, modifica e gestisci liberamente prodotti, prezzi e quantità.</p>

            <div className="form-card">
              <h3>{editingProduct ? 'Modifica prodotto' : 'Aggiungi prodotto'}</h3>

              <div className="form-grid">
                <label>Nome prodotto
                  <input value={productName} onChange={e => setProductName(e.target.value)} placeholder="Nome prodotto" />
                </label>
                <label>Categoria
                  <select value={productCategory} onChange={e => setProductCategory(e.target.value)}>
                    {['Manzo', 'Suino', 'Pollame', 'Ovini', 'Preparati', 'Box', 'Altro'].map(c => (
                      <option key={c}>{c}</option>
                    ))}
                  </select>
                </label>
                <label>Unità di vendita
                  <select value={productUnit} onChange={e => setProductUnit(e.target.value as Unit)}>
                    <option value="kg">Peso (kg)</option>
                    <option value="pz">Pezzi</option>
                    <option value="conf">Confezioni</option>
                    <option value="vaschetta">Vaschette</option>
                  </select>
                </label>
                <label>Prezzo in euro
                  <input type="number" min="0" step="0.01" value={productPrice} onChange={e => setProductPrice(e.target.value)} placeholder="0,00" />
                </label>
                <label>Quantità iniziale in magazzino
                  <input type="number" min="0" step="0.001" value={productStock} onChange={e => setProductStock(e.target.value)} placeholder="0" />
                </label>
                <label>Avviso scorte sotto
                  <input type="number" min="0" step="0.001" value={productMinStock} onChange={e => setProductMinStock(e.target.value)} />
                </label>
              </div>

              <div className="actions">
                <button onClick={saveProduct}>{editingProduct ? 'SALVA MODIFICHE' : '+ AGGIUNGI PRODOTTO'}</button>
                {editingProduct !== null && (
                  <button className="secondary" onClick={resetProductForm}>Annulla modifica</button>
                )}
              </div>
            </div>

            <label>Cerca prodotto
              <input value={productSearch} onChange={e => setProductSearch(e.target.value)} placeholder="Nome o categoria" />
            </label>

            {visibleProducts.map(p => (
              <div className="order-card" key={p.id}>
                <div className="section-heading">
                  <div>
                    <strong>{p.name}</strong>
                    <p className="muted">{p.category} · {formatMoney(p.price)} / {unitLabel(p.unit)}</p>
                    <p>Disponibilità: {formatQuantity(p.stock)} {unitLabel(p.unit)}</p>
                  </div>
                  <div className="order-actions">
                    <button className="secondary" onClick={() => startEditProduct(p)}>Modifica</button>
                    <button className="danger" onClick={() => deleteProduct(p.id)}>Elimina</button>
                  </div>
                </div>
              </div>
            ))}

            {visibleProducts.length === 0 && <p className="muted">Nessun prodotto trovato.</p>}
          </section>
        )}

        {page === 'Clienti' && (
          <section className="content">
            <h2>Anagrafica clienti</h2>
            <p className="muted">I clienti vengono registrati automaticamente quando crei un'ordinazione.</p>

            <div className="stats">
              <div className="stat">
                <p>CLIENTI REGISTRATI</p>
                <h2>{clients.length}</h2>
              </div>
              <div className="stat">
                <p>ORDINI TOTALI</p>
                <h2>{orders.length}</h2>
              </div>
            </div>

            {clients.map((client, i) => (
              <div className="order-card" key={`${client.name}-${i}`}>
                <h3>{client.name}</h3>
                <p>{client.phone || 'Telefono non disponibile'}</p>
                <p>Ordinazioni: {client.orders}</p>
                <p>Valore ordinazioni: {formatMoney(client.spent)}</p>
              </div>
            ))}

            {clients.length === 0 && <p className="muted">Ancora nessun cliente registrato.</p>}
          </section>
        )}

        {page === 'Magazzino' && (
          <section className="content">
            <h2>Gestione magazzino</h2>
            <p className="muted">Aggiorna manualmente le quantità disponibili per ogni prodotto.</p>

            <div className="stats">
              <div className="stat">
                <p>PRODOTTI</p>
                <h2>{products.length}</h2>
              </div>
              <div className="stat">
                <p>SCORTE BASSE</p>
                <h2>{lowStockProducts.length}</h2>
              </div>
            </div>

            {products.map(p => (
              <div className="order-card" key={p.id}>
                <div className="section-heading">
                  <div>
                    <strong>{p.name}</strong>
                    <p className="muted">{p.category}</p>
                    <p>
                      Disponibilità: <strong>{formatQuantity(p.stock)} {unitLabel(p.unit)}</strong>
                    </p>
                    {p.stock <= Math.max(settings.lowStockAlert, p.minStock) && (
                      <span className="warning-text">Scorta bassa</span>
                    )}
                  </div>
                  <div>
                    {editingStock === p.id ? (
                      <div className="stock-edit">
                        <input type="number" min="0" step="0.001" value={stockValue} onChange={e => setStockValue(e.target.value)} />
                        <button onClick={() => saveStock(p.id)}>Salva</button>
                        <button className="secondary" onClick={() => setEditingStock(null)}>×</button>
                      </div>
                    ) : (
                      <button className="secondary" onClick={() => {
                        setEditingStock(p.id)
                        setStockValue(String(p.stock))
                      }}>Aggiorna scorta</button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </section>
        )}

        {page === 'Statistiche' && (
          <section className="content">
            <h2>Statistiche attività</h2>

            <div className="stats">
              <div className="stat">
                <p>ORDINAZIONI</p>
                <h2>{orders.length}</h2>
              </div>
              <div className="stat">
                <p>COMPLETATE</p>
                <h2>{completedOrders.length}</h2>
              </div>
              <div className="stat">
                <p>INCASSI COMPLETATI</p>
                <h2>{formatMoney(revenue)}</h2>
              </div>
              <div className="stat">
                <p>SCONTRINO MEDIO</p>
                <h2>{formatMoney(completedOrders.length ? revenue / completedOrders.length : 0)}</h2>
              </div>
            </div>

            <div className="order-card">
              <h3>Riepilogo ordinazioni</h3>
              {['Da preparare', 'In preparazione', 'Pronto', 'Completato'].map(status => (
                <div className="section-heading" key={status}>
                  <span>{status}</span>
                  <strong>{orders.filter(o => o.status === status).length}</strong>
                </div>
              ))}
            </div>

            <div className="order-card">
              <h3>Modalità di consegna</h3>
              <p>Ritiro in macelleria: {orders.filter(o => o.delivery === 'Ritiro in macelleria').length}</p>
              <p>Consegna a domicilio: {orders.filter(o => o.delivery === 'Consegna a domicilio').length}</p>
            </div>
          </section>
        )}

        {page === 'Impostazioni' && (
          <section className="content">
            <h2>Impostazioni gestionali</h2>

            <div className="form-card">
              <h3>Personalizzazione</h3>
              <label>Nome attività
                <input value={settings.businessName} onChange={e => setSettings(old => ({ ...old, businessName: e.target.value }))} />
              </label>
              <label>Soglia generale avviso magazzino
                <input type="number" min="0" value={settings.lowStockAlert} onChange={e => setSettings(old => ({ ...old, lowStockAlert: Math.max(0, Number(e.target.value)) }))} />
              </label>
              <p className="muted">Puoi anche impostare una soglia individuale per ogni prodotto dal catalogo.</p>
            </div>

            <div className="form-card">
              <h3>Backup dei dati</h3>
              <p className="muted">Esporta una copia di sicurezza di prodotti, ordinazioni e impostazioni.</p>
              <div className="actions">
                <button onClick={exportData}>ESPORTA BACKUP</button>
                <label className="import-button">
                  IMPORTA BACKUP
                  <input type="file" accept=".json,application/json" onChange={importData} />
                </label>
              </div>
            </div>

            <div className="form-card">
              <h3>Informazioni</h3>
              <p>Mannara Manager · Versione 2.0</p>
              <p className="muted">Gestionale per la gestione di ordinazioni, prodotti, clienti e magazzino.</p>
            </div>
          </section>
        )}
      </main>
    </div>
  )
}

export default App
