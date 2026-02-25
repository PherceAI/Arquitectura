import React, { useState, useEffect } from 'react';
import { Key, Eye, EyeOff, CheckCircle, AlertCircle, X, ExternalLink, Trash2 } from 'lucide-react';
import { getApiKey, setApiKey, removeApiKey, hasApiKey, isValidApiKeyFormat } from '../services/apiKeyManager';

interface ApiKeyModalProps {
    isOpen: boolean;
    onClose: () => void;
    onKeySet: () => void;
}

const ApiKeyModal: React.FC<ApiKeyModalProps> = ({ isOpen, onClose, onKeySet }) => {
    const [apiKey, setApiKeyValue] = useState('');
    const [showKey, setShowKey] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [hasExistingKey, setHasExistingKey] = useState(false);

    useEffect(() => {
        if (isOpen) {
            const existingKey = getApiKey();
            setHasExistingKey(!!existingKey);
            if (existingKey) {
                setApiKeyValue(existingKey.slice(0, 10) + '...' + existingKey.slice(-4));
            } else {
                setApiKeyValue('');
            }
            setError(null);
            setShowKey(false);
        }
    }, [isOpen]);

    const handleSave = () => {
        const trimmedKey = apiKey.trim();

        if (!trimmedKey) {
            setError('Por favor ingresa una clave API');
            return;
        }

        if (hasExistingKey && apiKey.includes('...')) {
            onClose();
            return;
        }

        if (!isValidApiKeyFormat(trimmedKey)) {
            setError('El formato de la clave API no parece válido. Debe tener entre 35-45 caracteres.');
            return;
        }

        setApiKey(trimmedKey);
        setError(null);
        onKeySet();
        onClose();
    };

    const handleRemoveKey = () => {
        removeApiKey();
        setApiKeyValue('');
        setHasExistingKey(false);
        setError(null);
    };

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setApiKeyValue(e.target.value);
        setError(null);
        if (hasExistingKey && !e.target.value.includes('...')) {
            setHasExistingKey(false);
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-[100] bg-gray-900/70 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in">
            <div className="bg-white rounded-3xl p-8 max-w-lg w-full shadow-2xl animate-slide-up relative">

                {/* Close Button */}
                <button
                    onClick={onClose}
                    className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 transition-colors p-2 rounded-full hover:bg-gray-100"
                >
                    <X size={20} />
                </button>

                {/* Header */}
                <div className="flex items-center gap-4 mb-6">
                    <div className="w-16 h-16 bg-gradient-to-br from-emerald-500 to-emerald-600 rounded-2xl flex items-center justify-center shadow-lg shadow-emerald-200">
                        <Key size={28} className="text-white" />
                    </div>
                    <div>
                        <h2 className="text-2xl font-bold text-gray-900 font-display">Configurar API Key</h2>
                        <p className="text-gray-500 text-sm">Google Gemini API</p>
                    </div>
                </div>

                {/* Info Box */}
                <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 mb-6">
                    <p className="text-emerald-800 text-sm">
                        Para usar <strong>Dakota Arch</strong>, necesitas una clave API de Google Gemini con facturación habilitada para acceder a <strong>Gemini 3 Pro</strong> y <strong>Veo</strong>.
                    </p>
                </div>

                {/* Input Field */}
                <div className="mb-6">
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                        Clave API de Gemini
                    </label>
                    <div className="relative">
                        <input
                            type={showKey ? 'text' : 'password'}
                            value={apiKey}
                            onChange={handleInputChange}
                            onFocus={() => {
                                if (hasExistingKey) {
                                    setApiKeyValue('');
                                    setHasExistingKey(false);
                                }
                            }}
                            placeholder="AIza..."
                            className={`w-full px-4 py-3 pr-20 rounded-xl border-2 transition-all font-mono text-sm ${error
                                ? 'border-red-300 focus:border-red-500 bg-red-50'
                                : 'border-gray-200 focus:border-emerald-500 bg-white'
                                } focus:outline-none focus:ring-4 focus:ring-emerald-100`}
                        />
                        <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1">
                            <button
                                onClick={() => setShowKey(!showKey)}
                                className="p-1.5 text-gray-400 hover:text-gray-600 transition-colors rounded-lg hover:bg-gray-100"
                                type="button"
                            >
                                {showKey ? <EyeOff size={18} /> : <Eye size={18} />}
                            </button>
                            {hasExistingKey && (
                                <button
                                    onClick={handleRemoveKey}
                                    className="p-1.5 text-red-400 hover:text-red-600 transition-colors rounded-lg hover:bg-red-50"
                                    type="button"
                                    title="Eliminar clave"
                                >
                                    <Trash2 size={18} />
                                </button>
                            )}
                        </div>
                    </div>
                    {error && (
                        <p className="mt-2 text-red-500 text-sm flex items-center gap-1">
                            <AlertCircle size={14} />
                            {error}
                        </p>
                    )}
                    {hasExistingKey && !error && (
                        <p className="mt-2 text-emerald-600 text-sm flex items-center gap-1">
                            <CheckCircle size={14} />
                            Clave API configurada
                        </p>
                    )}
                </div>

                {/* Actions */}
                <div className="flex gap-3">
                    <button
                        onClick={handleSave}
                        className="flex-1 bg-primary-600 hover:bg-primary-700 text-white flex items-center justify-center gap-2 py-3.5 rounded-2xl font-bold transition-all shadow-lg shadow-primary-100/50 active:scale-95"
                    >
                        <CheckCircle size={18} />
                        Guardar Clave
                    </button>
                </div>

                {/* Help Link */}
                <div className="mt-6 pt-4 border-t border-gray-100">
                    <a
                        href="https://aistudio.google.com/apikey"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sm text-gray-500 hover:text-emerald-600 transition-colors flex items-center gap-1 justify-center"
                    >
                        <ExternalLink size={14} />
                        Obtener una clave API en Google AI Studio
                    </a>
                </div>

                {/* Security Notice */}
                <p className="mt-4 text-xs text-gray-400 text-center">
                    Tu clave se almacena localmente en este dispositivo y nunca se envía a nuestros servidores
                </p>
            </div>
        </div>
    );
};

export default ApiKeyModal;
