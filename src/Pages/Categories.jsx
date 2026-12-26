import { Link } from 'react-router-dom';
import '../Components/Homepage.css';

const categories = [
  { name: 'Development', count: 12, color: '#3B82F6' },
  { name: 'Design', count: 8, color: '#8B5CF6' },
  { name: 'Games', count: 5, color: '#10B981' },
  { name: 'Tutorial', count: 15, color: '#F59E0B' },
];

export const CategoryGrid = () => (
  <div className="container">
    <div className="section-header">
      <h2>Browse by Category</h2>
      <p>Find content that interests you most</p>
    </div>
    <div className="categories-grid">
      {categories.map((category) => (
        <div
          key={category.name}
          className="category-card hover-pop"
          style={{ '--category-color': category.color }}
        >
          <div className="category-icon" style={{ backgroundColor: category.color }}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"></path>
              <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"></path>
            </svg>
          </div>
          <h3 className="category-name">{category.name}</h3>
          <p className="category-count">{category.count} articles</p>
        </div>
      ))}
    </div>
  </div>
);

const Categories = () => (
  <main className="categories-section container">
    <Link className="nav-link" to="/homepage">← Home</Link>
    <CategoryGrid />
  </main>
);

export default Categories;
