import React, { useState } from 'react';
import { Image as ImageIcon, Trash2, Plus } from 'lucide-react';
import { useAppContext } from '../store';
import { Card, PageHeader, Button, Input } from '../components/admin/AdminUI';

export const AdminGallery: React.FC = () => {
  const { settings, saveSettings } = useAppContext();
  const [newUrl, setNewUrl] = useState('');

  const handleAdd = async () => {
    const trimmed = newUrl.trim();
    if (!trimmed) return;
    const banner = { id: Date.now().toString(), imageUrl: trimmed, active: true };
    await saveSettings({ ...settings, banners: [...settings.banners, banner] });
    setNewUrl('');
  };

  const handleDelete = async (id: string) => {
    await saveSettings({ ...settings, banners: settings.banners.filter((b) => b.id !== id) });
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto animate-in fade-in duration-300">
      <PageHeader
        title="Banners"
        description="Imagens usadas no carrossel e destaques da loja."
        icon={<ImageIcon className="w-5 h-5" />}
      />

      <Card className="p-4 sm:p-5 mb-5">
        <div className="flex flex-col sm:flex-row gap-2">
          <Input
            type="url"
            value={newUrl}
            onChange={(e) => setNewUrl(e.target.value)}
            placeholder="https://exemplo.com/imagem.jpg"
            className="flex-1"
          />
          <Button onClick={handleAdd} className="w-full sm:w-auto">
            <Plus className="w-4 h-4" /> Adicionar banner
          </Button>
        </div>
      </Card>

      <div className="grid grid-cols-1 xs:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
        {settings.banners.map((img) => (
          <div
            key={img.id}
            className="group relative aspect-[16/10] xs:aspect-square bg-gray-100 rounded-2xl overflow-hidden border border-gray-200"
          >
            <img src={img.imageUrl} loading="lazy" className="w-full h-full object-cover" alt="Banner da loja" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent md:bg-black/40 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity flex items-end justify-end p-2.5 md:items-center md:justify-center">
              <button
                type="button"
                onClick={() => handleDelete(img.id)}
                aria-label="Excluir banner"
                className="w-11 h-11 bg-red-600 text-white rounded-full shadow-lg flex items-center justify-center hover:bg-red-700 active:scale-95 transition-all"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
        {settings.banners.length === 0 && (
          <Card className="col-span-full py-16 px-4 text-center text-sm text-gray-400">
            Nenhum banner adicionado.
          </Card>
        )}
      </div>
    </div>
  );
};
