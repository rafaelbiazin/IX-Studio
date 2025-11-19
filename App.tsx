import React, { useState, useRef } from 'react';
import { Camera, Upload, Check, RefreshCw, Download, ChevronLeft, User, Plus, X, Trash2 } from 'lucide-react';
import { ModelType, ProcessingState } from './types';
import { processInputImage, formatOutputImage, triggerDownload } from './utils/imageUtils';
import { generateFashionModel } from './services/geminiService';
import { Button } from './components/Button';

const App: React.FC = () => {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [selectedModel, setSelectedModel] = useState<ModelType>(ModelType.WOMAN);
  // Changed to array to hold multiple look items
  const [inputImages, setInputImages] = useState<string[]>([]);
  const [outputImage, setOutputImage] = useState<string | null>(null);
  const [processing, setProcessing] = useState<ProcessingState>({ status: 'idle' });
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Handle file selection (supports multiple)
  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    try {
      setProcessing({ status: 'compressing', message: 'Otimizando imagens...' });
      
      const newImages: string[] = [];
      
      // Process all selected files
      for (let i = 0; i < files.length; i++) {
        const processed = await processInputImage(files[i]);
        newImages.push(processed);
      }

      // Append new images to existing list
      setInputImages(prev => [...prev, ...newImages]);
      setProcessing({ status: 'idle' });
      
      // Reset input so same files can be selected again if needed (edge case)
      if (fileInputRef.current) fileInputRef.current.value = '';

    } catch (error) {
      console.error("File processing error", error);
      setProcessing({ status: 'error', message: 'Erro ao processar imagens.' });
    }
  };

  const removeImage = (indexToRemove: number) => {
    setInputImages(prev => prev.filter((_, index) => index !== indexToRemove));
  };

  const goToStep2 = () => {
    if (inputImages.length > 0) {
      setStep(2);
    }
  };

  // Trigger generation
  const handleGenerate = async () => {
    if (inputImages.length === 0) return;

    try {
      setProcessing({ status: 'generating', message: 'Criando modelo com o look...' });
      
      // 1. Generate AI Image using ALL input images
      const rawGeneratedImage = await generateFashionModel(inputImages, selectedModel);
      
      setProcessing({ status: 'formatting', message: 'Formatando 1280x1920...' });
      
      // 2. Format to exact 1280x1920 (2:3)
      const finalImage = await formatOutputImage(rawGeneratedImage);
      
      setOutputImage(finalImage);
      setStep(3);
      setProcessing({ status: 'complete' });
    } catch (error) {
      console.error("Generation error", error);
      setProcessing({ status: 'error', message: 'Falha na criação. Tente novamente.' });
    }
  };

  const handleDownload = () => {
    if (outputImage) {
      triggerDownload(outputImage, `studio-ai-look-${Date.now()}.jpg`);
    }
  };

  const resetApp = () => {
    setStep(1);
    setInputImages([]);
    setOutputImage(null);
    setProcessing({ status: 'idle' });
  };

  // UI Components for Steps
  const renderModelSelector = () => (
    <div className="grid grid-cols-2 gap-3 mb-6">
      {Object.values(ModelType).map((type) => (
        <button
          key={type}
          onClick={() => setSelectedModel(type)}
          className={`p-4 rounded-xl border-2 text-sm font-semibold capitalize transition-all ${
            selectedModel === type
              ? 'border-brand-600 bg-brand-50 text-brand-600'
              : 'border-gray-200 bg-white text-gray-600 hover:border-brand-300'
          }`}
        >
          {type}
        </button>
      ))}
    </div>
  );

  return (
    <div className="min-h-screen flex flex-col bg-gray-50 max-w-md mx-auto shadow-2xl overflow-hidden relative">
      {/* Header */}
      <header className="bg-white px-6 py-5 border-b border-gray-100 sticky top-0 z-10">
        <div className="flex items-center justify-between">
          {step > 1 && (
            <button onClick={() => setStep(step - 1 as any)} className="p-1 -ml-2 text-gray-400 hover:text-gray-900">
              <ChevronLeft size={24} />
            </button>
          )}
          <h1 className="text-xl font-bold tracking-tight text-gray-900 flex items-center gap-2">
            STUDIO<span className="text-brand-600">AI</span>
          </h1>
          <div className="w-6"></div> {/* Spacer */}
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto p-6 scrollbar-hide">
        
        {/* Step 1: Upload Look Items */}
        {step === 1 && (
          <div className="flex flex-col h-full animate-fade-in">
            <div className="text-center mb-6">
              <h2 className="text-2xl font-bold text-gray-900 mb-2">Monte o Look</h2>
              <p className="text-gray-500">Adicione fotos das peças (roupa, calça, sapato) para criar o look completo.</p>
            </div>

            {/* Image Grid / Dropzone */}
            <div className="flex-1">
              {inputImages.length === 0 ? (
                <div 
                  onClick={() => fileInputRef.current?.click()}
                  className="h-80 border-3 border-dashed border-gray-300 rounded-3xl p-8 flex flex-col items-center justify-center bg-white cursor-pointer hover:bg-gray-50 hover:border-brand-400 transition-colors"
                >
                  <div className="bg-brand-50 p-6 rounded-full mb-4">
                    <Camera size={40} className="text-brand-600" />
                  </div>
                  <p className="font-semibold text-gray-700">Adicionar Peças</p>
                  <p className="text-xs text-gray-400 mt-2 text-center">Você pode selecionar várias fotos</p>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3">
                  {inputImages.map((img, idx) => (
                    <div key={idx} className="relative aspect-[3/4] rounded-xl overflow-hidden border border-gray-200 shadow-sm group">
                      <img src={img} alt={`Item ${idx}`} className="w-full h-full object-cover" />
                      <button 
                        onClick={() => removeImage(idx)}
                        className="absolute top-2 right-2 bg-white/90 text-red-500 p-1.5 rounded-full shadow-sm hover:bg-red-50 transition-colors"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  ))}
                  
                  {/* Add More Card */}
                  <div 
                    onClick={() => fileInputRef.current?.click()}
                    className="aspect-[3/4] border-2 border-dashed border-gray-300 rounded-xl flex flex-col items-center justify-center text-gray-400 cursor-pointer hover:bg-gray-50 hover:border-brand-400 hover:text-brand-600 transition-colors"
                  >
                    <Plus size={32} />
                    <span className="text-xs font-medium mt-1">Adicionar</span>
                  </div>
                </div>
              )}
            </div>

            <input 
              type="file" 
              accept="image/*" 
              multiple // Allow multiple files
              ref={fileInputRef} 
              onChange={handleFileSelect} 
              className="hidden" 
            />

            <div className="mt-6 sticky bottom-0 bg-gray-50 pt-2">
               <Button 
                fullWidth 
                onClick={goToStep2}
                disabled={inputImages.length === 0}
                className={inputImages.length === 0 ? 'opacity-50' : ''}
              >
                Continuar ({inputImages.length} itens)
              </Button>
            </div>
          </div>
        )}

        {/* Step 2: Configuration */}
        {step === 2 && inputImages.length > 0 && (
          <div className="flex flex-col h-full animate-fade-in">
            <div className="flex-1">
              {/* Look Preview Strip */}
              <div className="mb-6">
                 <p className="text-sm font-medium text-gray-500 mb-2">Itens do Look ({inputImages.length}):</p>
                 <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
                   {inputImages.map((img, idx) => (
                     <div key={idx} className="flex-shrink-0 w-20 h-28 rounded-lg overflow-hidden border border-gray-200">
                       <img src={img} alt="part" className="w-full h-full object-cover" />
                     </div>
                   ))}
                 </div>
              </div>

              <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                <User size={20} />
                Escolha o Modelo
              </h3>
              {renderModelSelector()}

              {processing.status === 'error' && (
                <div className="bg-red-50 text-red-600 p-4 rounded-xl mb-4 text-sm text-center border border-red-100">
                  {processing.message}
                </div>
              )}
            </div>

            <div className="sticky bottom-0 pt-4 bg-gray-50">
              <Button 
                fullWidth 
                onClick={handleGenerate}
                isLoading={processing.status !== 'idle' && processing.status !== 'error'}
                className="shadow-lg shadow-brand-500/30"
              >
                {processing.status !== 'idle' && processing.status !== 'error' 
                  ? processing.message 
                  : 'Gerar Look no Modelo'}
              </Button>
            </div>
          </div>
        )}

        {/* Step 3: Result */}
        {step === 3 && outputImage && (
          <div className="flex flex-col h-full animate-fade-in">
            <div className="text-center mb-4">
              <h2 className="text-xl font-bold text-gray-900">Resultado Profissional</h2>
              <p className="text-xs text-gray-500">Formato 2:3 • 1280x1920 • JPG</p>
            </div>

            <div className="relative rounded-lg overflow-hidden shadow-2xl mb-6 ring-4 ring-white">
              <img src={outputImage} alt="Generated Model" className="w-full h-auto" />
            </div>

            <div className="grid gap-3 mt-auto">
              <Button 
                fullWidth 
                onClick={handleDownload}
                className="bg-green-600 hover:bg-green-700 focus:ring-green-500 shadow-lg shadow-green-500/30 flex items-center justify-center gap-2"
              >
                <Download size={20} />
                Salvar na Galeria
              </Button>
              
              <p className="text-[10px] text-center text-gray-400 mb-2">
                *Se o download não iniciar, toque e segure na imagem para salvar.
              </p>

              <Button 
                variant="secondary" 
                fullWidth 
                onClick={resetApp}
                className="flex items-center justify-center gap-2"
              >
                <RefreshCw size={18} />
                Criar Novo Look
              </Button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default App;