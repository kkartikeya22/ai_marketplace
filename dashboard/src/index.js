import React, { lazy, Suspense } from 'react';
import ReactDOM from 'react-dom/client';
import { Toaster } from 'react-hot-toast'
import store from './store/index'
import { Provider } from 'react-redux'
import './index.css';
import Loading from './views/components/Loading'
import reportWebVitals from './reportWebVitals';
import { BrowserRouter } from 'react-router-dom'
import { PuffLoader } from 'react-spinners';
const App = lazy(() => import('./App'))
const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <BrowserRouter>
  <Provider store={store}>
    <Suspense fallback={
      <div className="min-w-screen min-h-screen flex justify-center items-center bg-gradient-to-br from-purple-50 via-pink-50 to-cyan-50">
        <PuffLoader color="#6B46C1" size={100} />
      </div>
    }>
      <App />
      <Toaster
        toastOptions={{
          position: 'top-right',
          style: {
            background: 'linear-gradient(to right, #4f46e5, #818cf8)',
            color: 'white',
            borderRadius: '12px',
            padding: '12px 16px',
            fontWeight: '500',
            boxShadow: '0 4px 8px rgba(0,0,0,0.1)',
          },
        }}
      />
    </Suspense>
  </Provider>
</BrowserRouter>

);
reportWebVitals();
