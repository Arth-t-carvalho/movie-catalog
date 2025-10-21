import { useEffect, useState } from 'react';
import SearchBar from './components/SearchBar';
import MovieCard from './components/MovieCard';
import MovieModal from './components/MovieModal';

export default function App() {
  const [movies, setMovies] = useState([]);
  const [term, setTerm] = useState('');
  const [selected, setSelected] = useState(null);
  const [favorites, setFavorites] = useState(() => {
    const raw = localStorage.getItem('favorites');
    return raw ? JSON.parse(raw) : [];
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [view, setView] = useState('home');

  const API = `https://www.omdbapi.com/?apikey=e183046a`;

  async function searchMovies(t) {
    try {
      setLoading(true);
      setError('');
      setTerm(t);
      if (!t) return setMovies([]);

      let url = '';
      const isYear = /^\d{4}$/.test(t.trim());

      // 🔹 Se for um ano (ex: 1999)
      if (isYear) {
        url = `${API}&type=movie&y=${t}&s=movie`;
      } else {
        url = `${API}&type=movie&s=${encodeURIComponent(t)}`;
      }

      const res = await fetch(url);
      const data = await res.json();

      if (data.Response === 'False' || !data.Search) {
        setMovies([]);
        setError(data.Error || 'Nenhum resultado encontrado.');
        return;
      }

      const detailed = await Promise.all(
        data.Search.slice(0, 12)
          .filter((m) => m.imdbID) // 🔒 garante que há um ID válido
          .map(async (m) => {
            try {
              const r = await fetch(`${API}&i=${m.imdbID}&plot=short`);
              const movieData = await r.json();
              if (movieData.Response === 'True') return movieData;
            } catch {
              return null;
            }
          })
      );

      // Remove nulos ou inválidos
      setMovies(detailed.filter(Boolean));
    } catch (e) {
      console.error(e);
      setError('Erro ao buscar filmes.');
    } finally {
      setLoading(false);
    }
  }

  function handleSearch(t) {
    searchMovies(t);
  }

  function toggleFavorite(movie) {
    setFavorites((prev) => {
      const exists = prev.some((f) => f.imdbID === movie.imdbID);
      if (exists) return prev.filter((f) => f.imdbID !== movie.imdbID);
      return [...prev, movie];
    });
  }

  useEffect(() => {
    localStorage.setItem('favorites', JSON.stringify(favorites));
  }, [favorites]);

  const isFavorite = (movie) => favorites.some((f) => f.imdbID === movie.imdbID);

  useEffect(() => {
    searchMovies('horror');
  }, []);

  return (
    <div className="container">
      <div className="topbar">
        <h1>🎬 Catálogo de Filmes</h1>

        <button className="button" onClick={() => setView('home')}>
          🏠 Home
        </button>

        <button className="button" onClick={() => setView('favorites')}>
          ⭐ Favoritos
        </button>

        <div className="favs">
          Total de Favoritos: <strong>{favorites.length}</strong>
        </div>
      </div>

      {view === 'home' && (
        <>
          <SearchBar onSearch={handleSearch} />
          {loading && <p>Carregando…</p>}
          {error && <p style={{ color: 'red' }}>Erro: {error}</p>}

          <div className="grid">
            {movies.map((movie) => (
              <MovieCard
                key={movie.imdbID}
                movie={movie}
                onDetails={setSelected}
                onToggleFavorite={toggleFavorite}
                isFavorite={isFavorite(movie)}
              />
            ))}
          </div>
        </>
      )}

      {view === 'favorites' && (
        <div className="grid">
          {favorites.length === 0 ? (
            <p>Você ainda não adicionou nenhum favorito.</p>
          ) : (
            favorites.map((movie) => (
              <MovieCard
                key={movie.imdbID}
                movie={movie}
                onDetails={setSelected}
                onToggleFavorite={toggleFavorite}
                isFavorite={true}
              />
            ))
          )}
        </div>
      )}

      <MovieModal movie={selected} onClose={() => setSelected(null)} />
    </div>
  );
}
