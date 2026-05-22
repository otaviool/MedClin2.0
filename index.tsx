import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App'; // Importação correta
import './index.css';

const container = document.getElementById('root');

if (container) {
  const root = createRoot(container);
  root.render(
    <StrictMode>
      <App /> 
    </StrictMode>
  );
} else {
  console.error("Erro: Não foi possível encontrar o elemento #root no seu index.html");
}