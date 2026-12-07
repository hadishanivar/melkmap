# Melk Map

Real Estate Price Visualizer

## Overview

Melk Map is an open-source web application that crawls apartment listings from Divar.ir and visualizes real estate prices across cities in Iran. Whether you're searching in Tehran, Mashhad, Isfahan, or smaller towns, Melk Map provides a clear, data-driven view of the housing market.

## Features

- 🗺️ Interactive map visualization of property prices
- 🏠 Real-time data crawling from Divar.ir
- 🔍 Advanced filtering options (city, size, etc.)
- 📊 Price heat map with color-coded legends
- 💻 Modern, responsive UI

## Tech Stack

- React 
- TypeScript
- Vite
- TailwindCSS
- DaisyUI

## Getting Started

### Prerequisites

- Node.js (v20 or higher)
- npm

### Installation

1. Clone the repository:
```bash
git clone https://github.com/nainemom/melkmap.git
cd melkmap
```

2. Install dependencies:
```bash
npm i
```

3. Start the development server:
```bash
npm run dev
```

4. Open your browser and visit `http://localhost:5173`

## Production / self-hosting

Run the production build (SPA + the `/divar` proxy worker) on port **4002**:

```bash
npm run build
npm start
```

To keep it running on a **Windows server** (PM2, auto-start after reboot,
firewall and public/HTTPS access), follow
[docs/windows-server.md](docs/windows-server.md):

```powershell
npm ci && npm run build
pm2 start ecosystem.config.cjs
pm2 save && pm2-startup install
```

## Usage

1. Select your desired area using the map
2. Adjust property size range and other filters as needed (optional)
3. Click the Crawl button to start crawling real estate data
4. View the results on the interactive map with color-coded price indicators

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

1. Fork the repository
2. Create your feature branch (`git checkout -b my-feature-name`)
3. Commit your changes (`git commit -m 'xyz'`)
4. Push to the branch (`git push origin my-feature-name`)
5. Open a Pull Request

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.


## Author

- [Amir Momenian](https://github.com/nainemom)