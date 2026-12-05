import React, { useState } from 'react';
import { Plus, Minus, Star } from 'lucide-react';
import { Product } from '@/types';
import { useAppContext } from '@/store';
import { ProductOptionsModal } from './ProductOptionsModal';

interface ProductCardProps {
  product: Product;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product }) => {
  const { settings, cart, addToCart, updateCartItem, getProductRating } = useAppContext();
  const [modalOpen, setModalOpen] = useState(false);
  const rating = getProductRating(product.id);

  const hasVariations = !!(product.variations && product.variations.length > 0);
  // Items in cart for this product (sum quantities)
  const productItems = cart.filter(item => item.product.id === product.id);
  const quantity = productItems.reduce((s, i) => s + i.quantity, 0);
  const singleItem = productItems.length === 1 && !hasVariations ? productItems[0] : null;

  const handleAdd = () => {
    if (hasVariations) {
      setModalOpen(true);
    } else {
      addToCart(product);
    }
  };

  return (
    <>
      <div className="bg-white rounded-3xl shadow-lg overflow-hidden group hover:shadow-xl transition-all duration-300">
        <div className="relative aspect-square overflow-hidden">
          <img
            src={product.image}
            alt={product.name}
            className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
          />
          {!product.isAvailable && (
            <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
              <span className="bg-gray-900 text-white px-4 py-2 rounded-full text-sm font-bold">
                Indisponível
              </span>
            </div>
          )}
          {product.isFeatured && product.isAvailable && (
            <span
              className="absolute top-3 left-3 text-white px-3 py-1 rounded-full text-xs font-bold"
              style={{ backgroundColor: settings.primaryColor }}
            >
              ⭐ Destaque
            </span>
          )}
          {product.originalPrice && product.isAvailable && (
            <span className="absolute top-3 right-3 bg-green-500 text-white px-3 py-1 rounded-full text-xs font-bold">
              -{Math.round((1 - product.price / product.originalPrice) * 100)}%
            </span>
          )}
        </div>

        <div className="p-4">
          <h3 className="font-bold text-gray-900 mb-1 line-clamp-1">{product.name}</h3>
          {rating.count > 0 && (
            <div className="flex items-center gap-1 mb-1">
              <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
              <span className="text-xs font-bold text-gray-700">{rating.avg.toFixed(1)}</span>
              <span className="text-[10px] text-gray-400">({rating.count})</span>
            </div>
          )}
          <p className="text-gray-500 text-sm mb-3 line-clamp-2">{product.description}</p>

          <div className="flex items-center justify-between">
            <div>
              {product.originalPrice && (
                <span className="text-gray-400 text-sm line-through mr-2">
                  R$ {product.originalPrice.toFixed(2)}
                </span>
              )}
              <span className="font-black text-lg" style={{ color: settings.primaryColor }}>
                R$ {product.price.toFixed(2)}
              </span>
              {hasVariations && (
                <span className="block text-[11px] text-gray-400 font-medium">a partir de</span>
              )}
            </div>

            {product.isAvailable && (
              <div className="flex items-center gap-2">
                {quantity > 0 && singleItem ? (
                  <>
                    <button
                      onClick={() => updateCartItem(singleItem.id, singleItem.quantity - 1)}
                      className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center hover:bg-gray-200 transition-colors"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <span className="w-8 text-center font-bold">{quantity}</span>
                    <button
                      onClick={handleAdd}
                      className="w-8 h-8 rounded-full text-white flex items-center justify-center transition-colors"
                      style={{ backgroundColor: settings.primaryColor }}
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </>
                ) : (
                  <button
                    onClick={handleAdd}
                    className="h-10 px-4 rounded-full text-white flex items-center gap-1 shadow-lg hover:scale-105 transition-transform font-bold text-sm"
                    style={{ backgroundColor: settings.primaryColor }}
                  >
                    <Plus className="w-4 h-4" />
                    {hasVariations ? 'Escolher' : ''}
                    {quantity > 0 && !hasVariations ? quantity : ''}
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {hasVariations && (
        <ProductOptionsModal product={product} isOpen={modalOpen} onClose={() => setModalOpen(false)} />
      )}
    </>
  );
};
