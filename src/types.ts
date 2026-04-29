export interface Movie {
  id: string;
  title: string;
  description: string;
  rating: number;
  year: number;
  duration: string;
  genre: string[];
  bannerUrl: string;
  posterUrl: string;
  trailerUrl?: string;
}

export interface Review {
  id: string;
  movieId: string;
  userId: string;
  userName: string;
  rating: number;
  comment: string;
  createdAt: any;
}

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  watchHistory: string[]; // List of movie IDs
  watchlist: string[]; // List of saved movie IDs
  favoriteGenres: string[];
  lastWatchedAt: any;
}

export const MOCK_MOVIES: Movie[] = [
  {
    id: '1',
    title: 'Interstellar',
    description: 'Insoniyat kelajagi uchun kosmos aro qidiruv. Vaqt va makon chegaralaridan tashqarida.',
    rating: 8.7,
    year: 2014,
    duration: '2h 49m',
    genre: ['Sci-Fi', 'Drama', 'Adventure'],
    bannerUrl: 'https://images.unsplash.com/photo-1446776811953-b23d57bd21aa?q=80&w=2072&auto=format&fit=crop',
    posterUrl: 'https://images.unsplash.com/photo-1614728263952-84ea256f9679?q=80&w=1000&auto=format&fit=crop',
    trailerUrl: 'zSWdZVtXT7E'
  },
  {
    id: '2',
    title: 'The Dark Knight',
    description: 'Gotham shahrini tartibsizlikdan qutqarishga harakat qilayotgan Batman va uning asashiy dushmani Joker.',
    rating: 9.0,
    year: 2008,
    duration: '2h 32m',
    genre: ['Action', 'Thriller', 'Crime'],
    bannerUrl: 'https://images.unsplash.com/photo-1478720568477-152d9b164e26?q=80&w=2070&auto=format&fit=crop',
    posterUrl: 'https://images.unsplash.com/photo-1509248961158-e54f6934749c?q=80&w=1000&auto=format&fit=crop',
    trailerUrl: 'EXeTwQWrcwY'
  },
  {
    id: '3',
    title: 'Inception',
    description: 'Tushlar ichidagi tush. Ong osti dunyosidagi eng murakkab o\'g\'irlik.',
    rating: 8.8,
    year: 2010,
    duration: '2h 28m',
    genre: ['Sci-Fi', 'Action', 'Mystery'],
    bannerUrl: 'https://images.unsplash.com/photo-1536440136628-849c177e76a1?q=80&w=2050&auto=format&fit=crop',
    posterUrl: 'https://images.unsplash.com/photo-1626814026160-2237a95fc5a0?q=80&w=1000&auto=format&fit=crop',
    trailerUrl: 'YoHD9XEInc0'
  },
  {
    id: '4',
    title: 'Dune: Part Two',
    description: 'Pol Atreidesning cho\'l sayyorasi Arrakis uchun kurashi davom etadi.',
    rating: 8.9,
    year: 2024,
    duration: '2h 46m',
    genre: ['Sci-Fi', 'Action', 'Adventure'],
    bannerUrl: 'https://images.unsplash.com/photo-1534447677768-be436bb09401?q=80&w=2088&auto=format&fit=crop',
    posterUrl: 'https://images.unsplash.com/photo-1534447677768-be436bb09401?q=80&w=1000&auto=format&fit=crop',
    trailerUrl: 'Way9Dexny3w'
  },
  {
    id: '5',
    title: 'Arrival',
    description: 'Sirli o\'zga sayyoraliklar Yerga kelishadi. Tilshunos ayol ularning asl maqsadini tushunishga harakat qiladi.',
    rating: 7.9,
    year: 2016,
    duration: '1h 56m',
    genre: ['Sci-Fi', 'Drama', 'Mystery'],
    bannerUrl: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?q=80&w=2072&auto=format&fit=crop',
    posterUrl: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?q=80&w=1000&auto=format&fit=crop',
    trailerUrl: 'tFMo3UJ4B4g'
  }
];
