'use client';

import { FormEvent, useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/browser';

type Comment = { id: string; display_name: string; body: string; created_at: string };

export function ArticleComments({ articleId, locale = 'en' }: { articleId: string; locale?: 'en' | 'hi' }) {
  const [comments, setComments] = useState<Comment[]>([]);
  const [name, setName] = useState('');
  const [body, setBody] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const hi = locale === 'hi';

  useEffect(() => {
    let active = true;
    const supabase = createClient();
    supabase.from('comments').select('id,display_name,body,created_at')
      .eq('article_id', articleId).eq('status', 'approved')
      .order('created_at', { ascending: false }).limit(50)
      .then(({ data }) => {
        if (active) { setComments((data || []) as Comment[]); setLoading(false); }
      });
    return () => { active = false; };
  }, [articleId]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (name.trim().length < 2 || body.trim().length < 2 || body.length > 2000) {
      setMessage(hi ? 'कृपया नाम और 2–2000 अक्षरों की टिप्पणी लिखें।' : 'Please enter your name and a comment (2–2,000 characters).');
      return;
    }
    setBusy(true); setMessage('');
    const supabase = createClient();
    const { error } = await supabase.from('comments').insert({
      article_id: articleId, display_name: name.trim().slice(0, 60), body: body.trim(), status: 'pending',
    });
    setBusy(false);
    if (error) setMessage(hi ? 'टिप्पणी भेजी नहीं जा सकी। कृपया फिर कोशिश करें।' : 'Could not submit your comment. Please try again.');
    else { setName(''); setBody(''); setMessage(hi ? 'धन्यवाद! आपकी टिप्पणी समीक्षा के बाद दिखाई देगी।' : 'Thank you. Your comment will appear after moderation.'); }
  }

  return <section className="comments" aria-labelledby="comments-title">
    <div className="comments-heading"><div><label>{hi ? 'पाठकों की राय' : 'READER DISCUSSION'}</label><h2 id="comments-title">{hi ? 'टिप्पणियाँ' : 'Comments'} ({comments.length})</h2></div></div>
    <form className="comment-form" onSubmit={submit}>
      <label>{hi ? 'आपका नाम' : 'Your name'}<input value={name} onChange={e => setName(e.target.value)} maxLength={60} required placeholder={hi ? 'नाम लिखें' : 'Enter your name'} /></label>
      <label>{hi ? 'अपनी टिप्पणी लिखें' : 'Your comment'}<textarea value={body} onChange={e => setBody(e.target.value)} maxLength={2000} rows={4} required placeholder={hi ? 'सम्मानजनक चर्चा करें…' : 'Join the discussion…'} /></label>
      <div className="comment-submit"><small>{hi ? 'टिप्पणियाँ प्रकाशित होने से पहले जाँची जाती हैं।' : 'Comments are reviewed before they appear.'}</small><button type="submit" disabled={busy}>{busy ? (hi ? 'भेज रहे हैं…' : 'Submitting…') : (hi ? 'टिप्पणी भेजें' : 'Post comment')}</button></div>
      {message && <p className="comment-message" role="status">{message}</p>}
    </form>
    <div className="comment-list">
      {loading ? <p>{hi ? 'टिप्पणियाँ लोड हो रही हैं…' : 'Loading comments…'}</p> : comments.length ? comments.map(comment => <article className="comment-item" key={comment.id}><b>{comment.display_name}</b><time>{new Date(comment.created_at).toLocaleString(hi ? 'hi-IN' : 'en-IN')}</time><p>{comment.body}</p></article>) : <p>{hi ? 'अभी कोई प्रकाशित टिप्पणी नहीं है। चर्चा की शुरुआत करें।' : 'No published comments yet. Start the conversation.'}</p>}
    </div>
  </section>;
}
