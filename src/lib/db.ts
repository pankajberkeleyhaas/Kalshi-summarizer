import fs from 'fs/promises';
import path from 'path';

const DB_PATH = path.join(process.cwd(), 'reviews.json');

export interface Review {
    id: string;
    eventId: string;
    user: string;
    text: string;
    videoUrl?: string; // For mock, we'll use base64 or relative paths
    timestamp: string;
}

export async function getReviews(eventId: string): Promise<Review[]> {
    try {
        const data = await fs.readFile(DB_PATH, 'utf-8');
        const reviews: Review[] = JSON.parse(data);
        return reviews.filter(r => r.eventId === eventId);
    } catch (error) {
        return [];
    }
}

export async function saveReview(review: Omit<Review, 'id' | 'timestamp'>) {
    try {
        let reviews: Review[] = [];
        try {
            const data = await fs.readFile(DB_PATH, 'utf-8');
            reviews = JSON.parse(data);
        } catch (e) {
            // File doesn't exist yet
        }

        const newReview: Review = {
            ...review,
            id: Math.random().toString(36).substring(7),
            timestamp: new Date().toISOString(),
        };

        reviews.push(newReview);
        await fs.writeFile(DB_PATH, JSON.stringify(reviews, null, 2));
        return newReview;
    } catch (error) {
        console.error('Save review error:', error);
        throw new Error('Failed to save review');
    }
}
