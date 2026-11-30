import { useEffect, useState, FormEvent } from 'react';

interface Post {
  id: number;
  title: string;
  content: string;
  created_at?: string;
}

const API_URL = 'http://127.0.0.1:8000/api/posts';

export default function App() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [search, setSearch] = useState('');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [editingId, setEditingId] = useState<number | null>(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const fetchPosts = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch(API_URL, {
        headers: { Accept: 'application/json' },
      });
      const text = await res.text();
      if (!res.ok) throw new Error('تعذر جلب المقالات من السيرفر');
      const data = JSON.parse(text);
      setPosts(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'حدث خطأ أثناء التحميل');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPosts();
  }, []);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setMessage('');

    try {
      const url = editingId ? `${API_URL}/${editingId}` : API_URL;
      const method = editingId ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({ title, content }),
      });

      const text = await res.text();
      const data = text ? JSON.parse(text) : {};
      if (!res.ok) {
        throw new Error(data.message || 'تأكد من تعبئة جميع الحقول بشكل صحيح');
      }

      setMessage(editingId ? 'تم تحديث المقال بنجاح' : 'تم إضافة المقال بنجاح');
      setTitle('');
      setContent('');
      setEditingId(null);
      await fetchPosts();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'حدث خطأ أثناء الحفظ');
    }
  };

  const handleEdit = (post: Post) => {
    setEditingId(post.id);
    setTitle(post.title);
    setContent(post.content);
    setMessage('');
    setError('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setTitle('');
    setContent('');
  };

  const handleDelete = async (id: number) => {
    if (!confirm('هل أنت متأكد من حذف هذا المقال؟')) return;
    setError('');
    setMessage('');

    try {
      const res = await fetch(`${API_URL}/${id}`, {
        method: 'DELETE',
        headers: { Accept: 'application/json' },
      });
      if (!res.ok) throw new Error('تعذر حذف المقال');
      setMessage('تم حذف المقال بنجاح');
      if (editingId === id) handleCancelEdit();
      await fetchPosts();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'حدث خطأ أثناء الحذف');
    }
  };

  const filteredPosts = posts.filter(
    (p) =>
      p.title.toLowerCase().includes(search.toLowerCase()) ||
      p.content.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div dir="rtl" className="page-shell">
      <header className="top-bar">
        <div>
          <span className="badge">React + Laravel API</span>
          <h1 className="main-title">لوحة إدارة المقالات</h1>
          <p className="subtitle">إنشاء وعرض وتعديل وحذف المقالات المتصلة بقاعدة البيانات</p>
        </div>
        <div className="stat-box">
          <span>إجمالي المقالات</span>
          <strong>{posts.length}</strong>
        </div>
      </header>

      {message && <div className="alert alert-success">{message}</div>}
      {error && <div className="alert alert-error">{error}</div>}

      <main className="grid-layout">
        <section className="panel form-panel">
          <div className="panel-head">
            <h2>{editingId ? `تعديل المقال #${editingId}` : 'إضافة مقال جديد'}</h2>
          </div>

          <form onSubmit={handleSubmit} className="post-form">
            <div className="field-group">
              <label htmlFor="post-title">عنوان المقال</label>
              <input
                id="post-title"
                type="text"
                placeholder="اكتب عنواناً واضحاً للمقال..."
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
            </div>

            <div className="field-group">
              <label htmlFor="post-content">محتوى المقال</label>
              <textarea
                id="post-content"
                rows={5}
                placeholder="اكتب تفاصيل أو نص المقال هنا..."
                value={content}
                onChange={(e) => setContent(e.target.value)}
                required
              />
            </div>

            <div className="btn-row">
              <button type="submit" className="btn btn-primary">
                {editingId ? 'حفظ التعديلات' : 'نشر المقال'}
              </button>
              {editingId && (
                <button type="button" onClick={handleCancelEdit} className="btn btn-ghost">
                  إلغاء التعديل
                </button>
              )}
            </div>
          </form>
        </section>

        <section className="panel list-panel">
          <div className="panel-head list-head">
            <h2>قائمة المقالات ({filteredPosts.length})</h2>
            <input
              type="text"
              className="search-input"
              placeholder="ابحث بالعنوان أو المحتوى..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          {loading ? (
            <div className="empty-state">جاري تحميل المقالات...</div>
          ) : filteredPosts.length === 0 ? (
            <div className="empty-state">
              {search ? 'لا توجد نتائج مطابقة لبحثك.' : 'لا توجد مقالات مضافة حالياً. ابدأ بإضافة أول مقال من النموذج.'}
            </div>
          ) : (
            <div className="posts-stack">
              {filteredPosts.map((post) => (
                <article key={post.id} className="post-card">
                  <div className="post-top">
                    <h3>{post.title}</h3>
                    <span className="post-id">#{post.id}</span>
                  </div>
                  <p className="post-body">{post.content}</p>
                  <div className="post-footer">
                    <span className="post-date">
                      {post.created_at ? new Date(post.created_at).toLocaleString('ar') : ''}
                    </span>
                    <div className="card-actions">
                      <button type="button" onClick={() => handleEdit(post)} className="btn btn-edit">
                        تعديل
                      </button>
                      <button type="button" onClick={() => handleDelete(post.id)} className="btn btn-delete">
                        حذف
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}