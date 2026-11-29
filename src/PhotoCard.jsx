import { useEffect, useState } from 'react';

export default function PhotoCard({ photo, getUrl, canDelete, onDelete }) {
  const [src, setSrc] = useState('');

  // Fetch a temporary signed S3 URL
  useEffect(() => {
    getUrl({ path: photo.path }).then(({ url }) => setSrc(url.href));
  }, [getUrl, photo.path]);

  return (
    <figure>
      {src && <img src={src} alt={photo.caption || 'Uploaded photo'} />}
      <figcaption>
        <span>{photo.caption}</span>
        {canDelete && <button onClick={onDelete}>Delete</button>}
      </figcaption>
    </figure>
  );
}
