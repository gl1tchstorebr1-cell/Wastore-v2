import React, { useState } from 'react';
import { useAppContext } from '@/store';
import { StoreHeader } from '@/components/store/StoreHeader';
import { StoreFooter } from '@/components/store/StoreFooter';
import { ProductCard } from '@/components/store/ProductCard';
import { CartDrawer } from '@/components/store/CartDrawer';
import { BannerCarousel } from '@/components/store/BannerCarousel';

const Storefront: React.FC = () => {
  const { settings, products, categories } = useAppContext();
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const filteredProducts = products.filter(product => {
    const matchesCategory = !selectedCategory
      ? true
      : selectedCategory === '1'
        ? product.isFeatured
        : product.categoryId === selectedCategory;
    const matchesSearch = product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      product.description.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  return (
    <div className="min-h-screen bg-gray-50">
      <StoreHeader 
        onCartClick={() => setIsCartOpen(true)} 
        onMenuClick={() => setIsMenuOpen(!isMenuOpen)} 
      />

      {/* Banner */}
      <div 
        className="relative h-48 md:h-64 bg-cover bg-center"
        style={{ backgroundImage: `url(${settings.bannerUrl})` }}
      >
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
        <div className="absolute bottom-0 left-0 right-0 p-6 text-white">
          <h2 className="text-2xl md:text-3xl font-black">{settings.name}</h2>
          <p className="text-white/80 text-sm md:text-base">{settings.description}</p>
        </div>
      </div>

      <BannerCarousel />

      <div className="container mx-auto px-4 py-6">
        {/* Search */}
        <div className="mb-6">
          <input
            type="text"
            placeholder="Buscar produtos..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="w-full bg-white border-2 border-gray-100 rounded-2xl px-5 py-4 outline-none focus:border-gray-200 transition-colors"
          />
        </div>

        {/* Categories */}
        <div className="flex gap-3 overflow-x-auto pb-4 mb-6 scrollbar-hide">
          {categories
            .sort((a, b) => a.order - b.order)
            .map(category => (
              <button
                key={category.id}
                onClick={() => setSelectedCategory(
                  selectedCategory === category.id ? null : category.id
                )}
                className={`flex items-center gap-2 px-5 py-3 rounded-2xl whitespace-nowrap font-bold text-sm transition-all ${
                  selectedCategory === category.id
                    ? 'text-white shadow-lg'
                    : 'bg-white text-gray-700 hover:bg-gray-100'
                }`}
                style={selectedCategory === category.id 
                  ? { backgroundColor: settings.primaryColor } 
                  : {}
                }
              >
                <span>{category.icon}</span>
                <span>{category.name}</span>
              </button>
            ))}
        </div>

        {/* Products Grid */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {filteredProducts.map(product => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>

        {filteredProducts.length === 0 && (
          <div className="text-center py-16 text-gray-400">
            <p className="text-lg">Nenhum produto encontrado</p>
          </div>
        )}
      </div>

      <StoreFooter />
      
      <CartDrawer isOpen={isCartOpen} onClose={() => setIsCartOpen(false)} />
    </div>
  );
};

export default Storefront;
