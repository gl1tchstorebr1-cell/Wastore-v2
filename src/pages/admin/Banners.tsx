import React, { useState } from 'react';
import { Plus, Trash2, Edit, ImageIcon } from 'lucide-react';
import { useAppContext } from '@/store';
import { PromoBanner } from '@/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';

const emptyBanner: Omit<PromoBanner, 'id'> = {
  title: '',
  imageUrl: '',
  link: '',
  startDate: '',
  endDate: '',
  active: true,
};

const Banners: React.FC = () => {
  const { banners, settings, addBanner, updateBanner, deleteBanner } = useAppContext();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState<Omit<PromoBanner, 'id'>>(emptyBanner);

  const openNew = () => {
    setEditId(null);
    setForm(emptyBanner);
    setOpen(true);
  };
  const openEdit = (b: PromoBanner) => {
    setEditId(b.id);
    setForm({ ...b });
    setOpen(true);
  };
  const handleSave = () => {
    if (!form.title || !form.imageUrl) {
      toast({ title: 'Preencha título e imagem', variant: 'destructive' });
      return;
    }
    if (editId) updateBanner(editId, form);
    else addBanner(form);
    setOpen(false);
    toast({ title: editId ? 'Banner atualizado' : 'Banner criado' });
  };

  const isActiveNow = (b: PromoBanner) => {
    if (!b.active) return false;
    const now = new Date();
    if (b.startDate && new Date(b.startDate) > now) return false;
    if (b.endDate && new Date(b.endDate) < now) return false;
    return true;
  };

  return (
    <div className="space-y-6 max-w-5xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-black text-gray-900">Banners</h1>
          <p className="text-gray-500">Banners promocionais programados por data.</p>
        </div>
        <Button onClick={openNew} className="gap-2" style={{ backgroundColor: settings.primaryColor }}>
          <Plus className="w-4 h-4" /> Novo Banner
        </Button>
      </div>

      {banners.length === 0 ? (
        <Card className="border-dashed border-2">
          <CardContent className="py-16 text-center text-gray-400">
            <ImageIcon className="w-12 h-12 mx-auto mb-3 opacity-50" />
            <p>Nenhum banner criado ainda.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {banners.map(b => (
            <Card key={b.id} className="border-none shadow-lg overflow-hidden">
              <div className="relative h-40 bg-gray-100">
                {b.imageUrl && <img src={b.imageUrl} alt={b.title} className="w-full h-full object-cover" />}
                <span className={`absolute top-3 right-3 px-3 py-1 rounded-full text-xs font-bold ${
                  isActiveNow(b) ? 'bg-green-500 text-white' : 'bg-gray-300 text-gray-700'
                }`}>
                  {isActiveNow(b) ? 'No ar' : 'Inativo'}
                </span>
              </div>
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="font-bold truncate">{b.title}</h3>
                    <p className="text-xs text-gray-500">
                      {b.startDate ? new Date(b.startDate).toLocaleDateString('pt-BR') : '∞'}
                      {' → '}
                      {b.endDate ? new Date(b.endDate).toLocaleDateString('pt-BR') : '∞'}
                    </p>
                    {b.link && <p className="text-[11px] text-blue-500 truncate mt-1">{b.link}</p>}
                  </div>
                  <div className="flex gap-1">
                    <Button size="icon" variant="outline" onClick={() => openEdit(b)}>
                      <Edit className="w-4 h-4" />
                    </Button>
                    <Button size="icon" variant="outline" className="text-red-500" onClick={() => deleteBanner(b.id)}>
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{editId ? 'Editar Banner' : 'Novo Banner'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium mb-1 block">Título</label>
              <Input value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} />
            </div>
            <div>
              <label className="text-sm font-medium mb-1 block">URL da imagem</label>
              <Input value={form.imageUrl} onChange={e => setForm({ ...form, imageUrl: e.target.value })} placeholder="https://..." />
            </div>
            <div>
              <label className="text-sm font-medium mb-1 block">Link ao clicar (opcional)</label>
              <Input value={form.link || ''} onChange={e => setForm({ ...form, link: e.target.value })} placeholder="https://..." />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-sm font-medium mb-1 block">Início</label>
                <Input type="datetime-local" value={form.startDate || ''} onChange={e => setForm({ ...form, startDate: e.target.value })} />
              </div>
              <div>
                <label className="text-sm font-medium mb-1 block">Fim</label>
                <Input type="datetime-local" value={form.endDate || ''} onChange={e => setForm({ ...form, endDate: e.target.value })} />
              </div>
            </div>
            <div className="flex items-center justify-between p-3 bg-gray-50 rounded-xl">
              <span className="font-medium">Ativo</span>
              <Switch checked={form.active} onCheckedChange={v => setForm({ ...form, active: v })} />
            </div>
            <Button onClick={handleSave} className="w-full" style={{ backgroundColor: settings.primaryColor }}>
              Salvar
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Banners;
