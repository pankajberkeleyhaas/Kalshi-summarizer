import crypto from 'crypto';

interface KalshiConfig {
    keyId: string;
    privateKey: string;
    baseUrl: string;
}

export class KalshiClient {
    private config: KalshiConfig;

    constructor(config: KalshiConfig) {
        this.config = config;
    }

    private sign(timestamp: string, method: string, path: string): string {
        const message = timestamp + method + path;
        const privateKey = crypto.createPrivateKey(this.config.privateKey);
        const signature = crypto.sign(
            'sha256',
            Buffer.from(message),
            {
                key: privateKey,
                padding: crypto.constants.RSA_PKCS1_PSS_PADDING,
                saltLength: crypto.constants.RSA_PSS_SALTLEN_DIGEST,
            }
        );
        return signature.toString('base64');
    }

    async request(method: string, path: string, body?: any) {
        const timestamp = Date.now().toString();
        const signature = this.sign(timestamp, method, path);

        const headers: Record<string, string> = {
            'KALSHI-ACCESS-KEY': this.config.keyId,
            'KALSHI-ACCESS-TIMESTAMP': timestamp,
            'KALSHI-ACCESS-SIGNATURE': signature,
            'Content-Type': 'application/json',
        };

        const url = `${this.config.baseUrl}${path}`;
        const response = await fetch(url, {
            method,
            headers,
            body: body ? JSON.stringify(body) : undefined,
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(`Kalshi API Error: ${response.status} ${JSON.stringify(errorData)}`);
        }

        return response.json();
    }

    async getMarkets(params: URLSearchParams) {
        return this.request('GET', `/trade-api/v2/markets?${params.toString()}`);
    }

    async getEvents(limit: number = 20) {
        return this.request('GET', `/trade-api/v2/events?limit=${limit}`);
    }

    async getEvent(eventTicker: string) {
        return this.request('GET', `/trade-api/v2/events/${eventTicker}`);
    }
}
