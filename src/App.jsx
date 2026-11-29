import { fetchAuthSession } from 'aws-amplify/auth';
import { generateClient } from 'aws-amplify/data';
import { getUrl, remove, uploadData } from 'aws-amplify/storage';
import { useEffect, useState } from 'react';
import { callApi } from './api.js';
import PhotoCard from './PhotoCard.jsx';

const client = generateClient();
const MAX_BYTES = 5 * 1024 * 1024;

export default function App({ signOut }) {
  const [me, setMe] = useState(null);
  const [photos, setPhotos] = useState([]);
  const [stats, setStats] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchAuthSession().then(({ tokens }) => {
      const claims = tokens.idToken.payload;
      setMe({
        id: claims.sub,
        email: claims.email,
        username: claims['cognito:username'],
        groups: claims['cognito:groups'] ?? [],
      });
    });
    const subscription = client.models.Photo.observeQuery().subscribe({
      next: ({ items }) =>
        setPhotos([...items].sort((a, b) => b.createdAt.localeCompare(a.createdAt))),
      error: () => setError('Could not load photos'),
    });
    return () => subscription.unsubscribe();
  }, []);

  const isAdmin = me?.groups.includes('Admins') ?? false;
  const isMine = (photo) =>
    photo.owner?.split('::').some((part) => part === me?.id || part === me?.username) ??
    false;

  async function run(task) {
    setBusy(true);
    setError('');
    try {
      await task();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  function upload(event) {
    event.preventDefault();
    const form = event.target;
    const file = form.file.files[0];
    run(async () => {
      if (!file.type.startsWith('image/')) throw new Error('Choose an image file');
      if (file.size > MAX_BYTES) throw new Error('Image must be under 5 MB');
      const name = `${Date.now()}-${file.name.replace(/[^\w.-]/g, '_')}`;
      const { path } = await uploadData({
        path: ({ identityId }) => `photos/${identityId}/${name}`,
        data: file,
        options: { contentType: file.type },
      }).result;
      const { errors } = await client.models.Photo.create({
        path,
        caption: form.caption.value.trim(),
      });
      if (errors) throw new Error(errors[0].message);
      form.reset();
    });
  }

  function deletePhoto(photo) {
    run(async () => {
      if (isMine(photo)) await remove({ path: photo.path });
      else await callApi(`photos?path=${encodeURIComponent(photo.path)}`, 'DELETE');
      const { errors } = await client.models.Photo.delete({ id: photo.id });
      if (errors) throw new Error(errors[0].message);
    });
  }

  return (
    <main>
      <header>
        <h1>Snapshelf</h1>
        <span>
          {me?.email} {me && <b>{me.groups.join(', ') || 'No group'}</b>}
        </span>
        <button onClick={signOut}>Sign out</button>
      </header>

      <form onSubmit={upload}>
        <input name="file" type="file" accept="image/*" required />
        <input name="caption" placeholder="Caption" maxLength={120} />
        <button disabled={busy}>{busy ? 'Working…' : 'Upload'}</button>
      </form>

      <section className="stats">
        <button onClick={() => run(async () => setStats(await callApi('stats')))}>
          Load stats (REST)
        </button>
        {stats && (
          <span>
            {stats.photos} photos, {(stats.bytes / 1024 / 1024).toFixed(2)} MB
          </span>
        )}
      </section>

      {error && <p role="alert">{error}</p>}

      <div className="grid">
        {photos.map((photo) => (
          <PhotoCard
            key={photo.id}
            photo={photo}
            getUrl={getUrl}
            canDelete={isMine(photo) || isAdmin}
            onDelete={() => deletePhoto(photo)}
          />
        ))}
      </div>
      {photos.length === 0 && <p>No photos yet.</p>}
    </main>
  );
}