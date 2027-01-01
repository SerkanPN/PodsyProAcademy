'use client';

import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { Pin, Send, Trash2 } from 'lucide-react';

interface CommunityPostRow {
  id: string;
  author_id: string;
  author_name: string;
  author_role: string;
  category: 'general' | 'activation' | 'qa' | 'wins';
  title: string;
  body: string;
  is_pinned: boolean;
  comment_count: number;
  created_at: string;
}

export function CommunityClient({
  initialPosts,
  currentUserId,
  isAdmin,
}: {
  initialPosts: CommunityPostRow[];
  currentUserId: string;
  isAdmin: boolean;
}) {
  const [posts, setPosts] = useState<CommunityPostRow[]>(initialPosts);
  const [filter, setFilter] = useState<string>('all');
  const [category, setCategory] = useState<'general' | 'activation' | 'qa' | 'wins'>('general');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [posting, setPosting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function refresh(cat = filter) {
    const supabase = createClient();
    const { data } = await supabase.rpc('get_community_posts_with_authors', {
      p_category: cat === 'all' ? null : cat,
    });
    if (data) setPosts(data as CommunityPostRow[]);
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !body.trim()) return;
    setPosting(true);
    setError(null);
    const supabase = createClient();
    const { error: err } = await supabase.from('community_posts').insert({
      author_id: currentUserId,
      category,
      title: title.trim(),
      body: body.trim(),
    });
    if (err) {
      setError(err.message);
    } else {
      setTitle('');
      setBody('');
      await refresh(filter);
    }
    setPosting(false);
  }

  async function handleDelete(id: string) {
    const supabase = createClient();
    await supabase.from('community_posts').delete().eq('id', id);
    await refresh(filter);
  }

  async function handleTogglePin(id: string, current: boolean) {
    const supabase = createClient();
    await supabase.from('community_posts').update({ is_pinned: !current }).eq('id', id);
    await refresh(filter);
  }

  return (
    <div className="space-y-6">
      {/* New Post */}
      <form
        onSubmit={handleCreate}
        className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="grid gap-3 sm:grid-cols-4">
          <input
            type="text"
            required
            placeholder="Post title..."
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-950 sm:col-span-3"
          />
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as typeof category)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none dark:border-slate-700 dark:bg-slate-950"
          >
            <option value="general">General</option>
            <option value="activation">Activation</option>
            <option value="qa">Q&A</option>
            <option value="wins">Wins</option>
          </select>
        </div>
        <textarea
          rows={3}
          required
          placeholder="Write your update or question..."
          value={body}
          onChange={(e) => setBody(e.target.value)}
          className="mt-3 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-950"
        />
        {error && <p className="mt-2 text-xs text-rose-600">{error}</p>}
        <div className="mt-3 flex justify-end">
          <button
            type="submit"
            disabled={posting}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            <Send className="h-3.5 w-3.5" />
            Publish Post
          </button>
        </div>
      </form>

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {['all', 'general', 'activation', 'qa', 'wins'].map((cat) => (
          <button
            key={cat}
            onClick={async () => {
              setFilter(cat);
              await refresh(cat);
            }}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition ${
              filter === cat
                ? 'bg-indigo-600 text-white'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Posts List */}
      <div className="space-y-4">
        {posts.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 p-10 text-center text-sm text-slate-500 dark:border-slate-700">
            No posts in this category yet.
          </div>
        ) : (
          posts.map((post) => (
            <article
              key={post.id}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    {post.is_pinned && (
                      <span className="inline-flex items-center gap-1 rounded bg-indigo-100 px-1.5 py-0.5 font-bold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                        <Pin className="h-3 w-3" /> Pinned
                      </span>
                    )}
                    <span className="rounded bg-slate-100 px-2 py-0.5 font-semibold uppercase text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                      {post.category}
                    </span>
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                      {post.author_name}
                    </span>
                    <span className="text-[11px] uppercase text-indigo-600 dark:text-indigo-400">
                      {post.author_role}
                    </span>
                    <span className="text-slate-400">
                      {new Date(post.created_at).toLocaleDateString()}
                    </span>
                  </div>
                  <h2 className="mt-2 text-base font-bold text-slate-900 dark:text-white">
                    {post.title}
                  </h2>
                  <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                    {post.body}
                  </p>
                </div>

                {(isAdmin || post.author_id === currentUserId) && (
                  <div className="flex items-center gap-1">
                    {isAdmin && (
                      <button
                        onClick={() => handleTogglePin(post.id, post.is_pinned)}
                        className="rounded p-1.5 text-slate-400 hover:bg-slate-100 hover:text-indigo-600 dark:hover:bg-slate-800"
                        title="Pin / Unpin"
                      >
                        <Pin className="h-4 w-4" />
                      </button>
                    )}
                    <button
                      onClick={() => handleDelete(post.id)}
                      className="rounded p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40"
                      title="Delete"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                )}
              </div>
            </article>
          ))
        )}
      </div>
    </div>
  );
}
