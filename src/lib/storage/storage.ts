import {
	DeleteObjectCommand,
	GetObjectCommand,
	HeadBucketCommand,
	PutObjectCommand,
	S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

const globalForStorage = globalThis as typeof globalThis & {
	scorecruitS3?: S3Client;
};

function getStorageConfig() {
	const bucket = process.env.S3_BUCKET;
	const endpoint = process.env.S3_ENDPOINT;
	const region = process.env.S3_REGION ?? "us-east-1";
	const accessKeyId = process.env.S3_ACCESS_KEY_ID;
	const secretAccessKey = process.env.S3_SECRET_ACCESS_KEY;

	if (!bucket || !endpoint || !accessKeyId || !secretAccessKey) {
		throw new Error("S3 storage configuration is incomplete.");
	}

	return {
		bucket,
		endpoint,
		region,
		accessKeyId,
		secretAccessKey,
		forcePathStyle: process.env.S3_FORCE_PATH_STYLE !== "false",
	};
}

function getS3Client() {
	if (globalForStorage.scorecruitS3) {
		return globalForStorage.scorecruitS3;
	}

	const config = getStorageConfig();
	const client = new S3Client({
		endpoint: config.endpoint,
		region: config.region,
		forcePathStyle: config.forcePathStyle,
		credentials: {
			accessKeyId: config.accessKeyId,
			secretAccessKey: config.secretAccessKey,
		},
	});

	if (process.env.NODE_ENV !== "production") {
		globalForStorage.scorecruitS3 = client;
	}

	return client;
}

export function createResumeStorageKey(resumeId: string, filename: string) {
	const safeFilename = filename
		.toLowerCase()
		.replace(/[^a-z0-9._-]+/g, "-")
		.replace(/^-+|-+$/g, "")
		.slice(0, 120);

	return `resumes/${resumeId}/${safeFilename || "resume"}`;
}

export async function uploadFile(input: {
	key: string;
	body: Buffer | Uint8Array;
	contentType: string;
}) {
	const config = getStorageConfig();
	await getS3Client().send(
		new PutObjectCommand({
			Bucket: config.bucket,
			Key: input.key,
			Body: input.body,
			ContentType: input.contentType,
		}),
	);

	return { bucket: config.bucket, key: input.key };
}

export async function getSignedDownloadUrl(key: string, expiresIn = 60 * 10) {
	const config = getStorageConfig();
	return getSignedUrl(
		getS3Client(),
		new GetObjectCommand({
			Bucket: config.bucket,
			Key: key,
		}),
		{ expiresIn },
	);
}

export async function deleteFile(key: string) {
	const config = getStorageConfig();
	await getS3Client().send(
		new DeleteObjectCommand({
			Bucket: config.bucket,
			Key: key,
		}),
	);
}

export async function checkBucketAccess() {
	const config = getStorageConfig();
	await getS3Client().send(new HeadBucketCommand({ Bucket: config.bucket }));
	return { bucket: config.bucket };
}
