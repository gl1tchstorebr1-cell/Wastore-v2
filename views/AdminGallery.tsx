
import React, { useState } from 'react';
import { Image as ImageIcon, Trash2, Plus } from 'lucide-react';
import { useAppContext } from '../store';
import { Card, PageHeader, Button, Input } from '../components/admin/AdminUI';

export const AdminGallery: React.FC = () => {
  const { settings, saveSettings } = useAppContext();
  const [newUrl, setNewUrl] = useState('');

  const handleAdd = async () => {
    if (!newUrl) return;
    const banner = { id: Date.now().toString(), imageUrl: newUrl, active: true };
    await saveSettings({ ...settings, banners: [...settings.banners, banner] });
    setNewUrl('');
  };

  const handleDelete = async (id: string) => {
    await saveSettings({ ...settings, banners: settings.banners.filter(b => b.id !== id) });
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto animate-in fade-in duration-300">
      <PageHeader
        title="Banners"
        description="Imagens usadas no carrossel da loja."
        icon={<ImageIcon className="w-5 h-5" />}
      />

      <Card className="p-4 sm:p-5 mb-6">
        <div className="flex flex-col sm:flex-row gap-2">
          <Input
            type="text"
            value={newUrl}
            onChange={e => setNewUrl(e.target.value)}
            placeholder="https://exemplo.com/imagem.jpg"
            className="flex-1"
          />
          <Button onClick={handleAdd}>
            <Plus className="w-4 h-4" /> Adicionar
          </Button>
        </div>
      </Card>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
        {settings.banners.map(img => (
          <div key={img.id} className="group relative aspect-square bg-gray-100 rounded-xl overflow-hidden border border-gray-100">
            <img src={img.imageUrl} className="w-full h-full object-cover" alt="Banner" />
            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
              <button
                onClick={() => handleDelete(img.id)}
                className="bg-red-600 text-white p-2.5 rounded-full hover:scale-110 transition-transform"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
        {settings.banners.length === 0 && (
          <div className="col-span-full py-16 text-center text-sm text-gray-400">Nenhum banner adicionado.</div>
        )}
      </div>
    </div>
  );
};
