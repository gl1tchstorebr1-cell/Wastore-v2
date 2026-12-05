
import React, { useState, useEffect, useRef } from 'react';
import { useAppContext } from '../store';
import { Storefront } from './Storefront';
import { StoreSettings, Banner } from '../types';
import { useNavigate } from 'react-router-dom';

export const VisualEditor: React.FC = () => {
  const { settings, saveSettings } = useAppContext();
  const [draft, setDraft] = useState<StoreSettings>(settings);
  const [activeSection, setActiveSection] = useState<'geral' | 'estilo' | 'banners' | 'layout'>('estilo');
  const [isSaving, setIsSaving] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    setDraft(settings);
  }, [settings]);

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await saveSettings(draft);
      alert('Design atualizado com sucesso!');
    } catch (e) {
      alert('Erro ao salvar design.');
    } finally {
      setIsSaving(false);
    }
  };

  const updateDraft = (key: keyof StoreSettings, value: any) => {
    setDraft(prev => ({ ...prev, [key]: value }));
  };

  const handleBannerUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const newBanner: Banner = { 
          id: Date.now().toString(), 
          imageUrl: reader.result as string, 
          active: true 
        };
        updateDraft('banners', [...draft.banners, newBanner]);
      };
      reader.readAsDataURL(file);
    }
    // Reset input para permitir selecionar o mesmo arquivo novamente se deletado
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const fonts = ['Inter', 'Poppins', 'Roboto', 'Montserrat', 'Open Sans'];

  return (
    <div className="h-screen flex overflow-hidden bg-gray-100 font-sans">
      {/* Sidebar de Edição */}
      <div className="w-80 bg-white border-r shadow-xl flex flex-col z-50">
        <header className="p-5 border-b flex items-center justify-between bg-blue-700 text-white">
          <div className="flex items-center gap-3">
            <span className="text-xl">🎨</span>
            <h1 className="font-bold text-base tracking-tight">Editor visual</h1>
          </div>
          <button onClick={() => navigate('/admin')} className="text-xs font-semibold opacity-70 hover:opacity-100 transition-opacity">Fechar</button>
        </header>

        <div className="flex-1 overflow-y-auto">
          {/* Navegação de Seções */}
          <div className="flex border-b bg-white sticky top-0 z-10">
            {(['geral', 'estilo', 'banners', 'layout'] as const).map(s => (
              <button 
                key={s}
                onClick={() => setActiveSection(s)}
                className={`flex-1 py-4 text-[11px] font-bold transition-all ${activeSection === s ? 'text-blue-700 border-b-2 border-blue-700 bg-blue-50/30' : 'text-gray-400 hover:text-gray-600'}`}
              >
                {s.charAt(0).toUpperCase() + s.slice(1)}
              </button>
            ))}
          </div>

          <div className="p-6 space-y-8">
            {activeSection === 'geral' && (
              <div className="space-y-6">
                <ControlGroup label="Nome da loja">
                  <input 
                    type="text" 
                    value={draft.name} 
                    onChange={e => updateDraft('name', e.target.value)}
                    className="editor-input" 
                  />
                </ControlGroup>
                <ControlGroup label="Logo URL">
                  <input 
                    type="text" 
                    value={draft.logoUrl} 
                    onChange={e => updateDraft('logoUrl', e.target.value)}
                    className="editor-input" 
                  />
                </ControlGroup>
                <ControlGroup label="WhatsApp">
                  <input 
                    type="text" 
                    value={draft.whatsapp} 
                    onChange={e => updateDraft('whatsapp', e.target.value)}
                    className="editor-input" 
                  />
                </ControlGroup>
              </div>
            )}

            {activeSection === 'estilo' && (
              <div className="space-y-6">
                <ControlGroup label="Fonte principal">
                  <select 
                    value={draft.fontFamily} 
                    onChange={e => updateDraft('fontFamily', e.target.value)}
                    className="editor-input"
                  >
                    {fonts.map(f => <option key={f} value={f}>{f}</option>)}
                  </select>
                </ControlGroup>
                
                <div className="grid grid-cols-2 gap-4">
                  <ControlGroup label="Cor principal">
                    <input 
                      type="color" 
                      value={draft.primaryColor} 
                      onChange={e => updateDraft('primaryColor', e.target.value)}
                      className="w-full h-10 rounded-lg cursor-pointer border-none p-0"
                    />
                  </ControlGroup>
                  <ControlGroup label="Texto">
                    <input 
                      type="color" 
                      value={draft.textColor} 
                      onChange={e => updateDraft('textColor', e.target.value)}
                      className="w-full h-10 rounded-lg cursor-pointer border-none p-0"
                    />
                  </ControlGroup>
                </div>

                <ControlGroup label={`Arredondamento botões (${draft.buttonRadius}px)`}>
                  <input 
                    type="range" min="0" max="30" 
                    value={draft.buttonRadius} 
                    onChange={e => updateDraft('buttonRadius', parseInt(e.target.value))}
                    className="w-full h-1.5 bg-gray-100 rounded-lg appearance-none cursor-pointer accent-blue-700"
                  />
                </ControlGroup>

                <ControlGroup label={`Arredondamento cards (${draft.cardRadius}px)`}>
                  <input 
                    type="range" min="0" max="40" 
                    value={draft.cardRadius} 
                    onChange={e => updateDraft('cardRadius', parseInt(e.target.value))}
                    className="w-full h-1.5 bg-gray-100 rounded-lg appearance-none cursor-pointer accent-blue-700"
                  />
                </ControlGroup>
              </div>
            )}

            {activeSection === 'banners' && (
              <div className="space-y-6">
                <input 
                  type="file" 
                  accept="image/*" 
                  className="hidden" 
                  ref={fileInputRef} 
                  onChange={handleBannerUpload}
                />
                <button 
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full py-3 bg-gray-100 rounded-lg text-xs font-bold hover:bg-gray-200 transition-colors flex items-center justify-center gap-2"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><path d="M12 5v14M5 12h14"/></svg>
                  Adicionar banner
                </button>
                <p className="text-center text-[9px] font-black uppercase text-gray-400 tracking-widest">Tamanho recomendado: 1920x640px (Wide)</p>
                <div className="space-y-3">
                  {draft.banners.map((b, i) => (
                    <div key={b.id} className="relative group rounded-lg overflow-hidden border border-gray-100 shadow-sm">
                      <img src={b.imageUrl} className="w-full h-20 object-cover" />
                      <button 
                        onClick={() => updateDraft('banners', draft.banners.filter((_, idx) => idx !== i))}
                        className="absolute top-2 right-2 bg-red-500 text-white p-1.5 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
                      </button>
                    </div>
                  ))}
                  {draft.banners.length === 0 && (
                    <div className="py-8 text-center text-gray-300 italic text-[11px]">
                      Nenhum banner adicionado
                    </div>
                  )}
                </div>
              </div>
            )}

            {activeSection === 'layout' && (
              <div className="space-y-6">
                <ControlGroup label="Tipo de visualização">
                  <div className="grid grid-cols-2 gap-3">
                    <button 
                      onClick={() => updateDraft('layoutType', 'grid')}
                      className={`p-4 border rounded-xl flex flex-col items-center gap-2.5 transition-all ${draft.layoutType === 'grid' ? 'bg-blue-50 border-blue-700 text-blue-700 shadow-sm' : 'bg-white text-gray-400 hover:border-gray-200'}`}
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect width="7" height="7" x="3" y="3" rx="1"/><rect width="7" height="7" x="14" y="3" rx="1"/><rect width="7" height="7" x="14" y="14" rx="1"/><rect width="7" height="7" x="3" y="14" rx="1"/></svg>
                      <span className="text-[11px] font-bold">Grade</span>
                    </button>
                    <button 
                      onClick={() => updateDraft('layoutType', 'list')}
                      className={`p-4 border rounded-xl flex flex-col items-center gap-2.5 transition-all ${draft.layoutType === 'list' ? 'bg-blue-50 border-blue-700 text-blue-700 shadow-sm' : 'bg-white text-gray-400 hover:border-gray-200'}`}
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="8" x2="21" y1="6" y2="6"/><line x1="8" x2="21" y1="12" y2="12"/><line x1="8" x2="21" y1="18" y2="18"/><line x1="3" x2="3.01" y1="6" y2="6"/><line x1="3" x2="3.01" y1="12" y2="12"/><line x1="3" x2="3.01" y1="18" y2="18"/></svg>
                      <span className="text-[11px] font-bold">Lista</span>
                    </button>
                  </div>
                </ControlGroup>
              </div>
            )}
          </div>
        </div>

        <footer className="p-4 border-t bg-gray-50/50">
          <button 
            onClick={handleSave}
            disabled={isSaving}
            className="w-full bg-blue-700 text-white py-4 rounded-xl font-bold text-sm shadow-xl transition-all hover:scale-[1.02] active:scale-95 disabled:opacity-50"
          >
            {isSaving ? 'Publicando...' : 'Publicar alterações'}
          </button>
        </footer>
      </div>

      {/* Preview do Catálogo */}
      <div className="flex-1 overflow-y-auto bg-gray-100 p-8 flex justify-center">
        <div className="w-full max-w-4xl bg-white shadow-2xl rounded-[32px] overflow-hidden border-8 border-gray-900 h-fit min-h-screen origin-top transform scale-95 transition-transform duration-500">
          <Storefront previewSettings={draft} />
        </div>
      </div>

      <style>{`
        .editor-input {
          width: 100%;
          background: #fdfdfd;
          border: 1px solid #e5e7eb;
          padding: 10px 14px;
          border-radius: 10px;
          font-size: 13px;
          font-weight: 500;
          outline: none;
          transition: all 0.2s;
        }
        .editor-input:focus {
          border-color: #1d4ed8;
          background: white;
          box-shadow: 0 0 0 4px rgba(29, 78, 216, 0.04);
        }
      `}</style>
    </div>
  );
};

const ControlGroup: React.FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => (
  <div className="space-y-2.5">
    <label className="block text-xs font-semibold text-gray-500 ml-1">{label}</label>
    {children}
  </div>
);
