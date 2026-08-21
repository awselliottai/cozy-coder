import { useRef, useState, type DragEvent } from 'react';
import { IKContext, IKUpload } from 'imagekitio-react';

export type ImageKitAuthentication = {
    signature: string;
    expire: number;
    token: string;
};

export type ImageKitUploadResult = {
    url?: string;
    filePath?: string;
    fileId?: string;
    name?: string;
};

interface Props {
    authenticator: () => Promise<ImageKitAuthentication>;
    onSuccess: (res: ImageKitUploadResult) => void;
    onError: (err: unknown) => void;
    displayImageUrl: string;
    publicKey: string;
    endpoint: string;
    title?: string;
    uploadTag: string;
    fileName: string;
}

export function ImageKitUploaderCard({
    authenticator,
    onSuccess,
    onError,
    displayImageUrl,
    publicKey,
    endpoint,
    title = 'Host an image on ImageKit',
    uploadTag,
    fileName,
}: Props) {
    const [isDragging, setIsDragging] = useState(false);
    const containerRef = useRef<HTMLDivElement>(null);
    const dragCounter = useRef(0);

    const handleDragEnter = (e: DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        dragCounter.current += 1;
        if (e.dataTransfer.items && e.dataTransfer.items.length > 0) {
            setIsDragging(true);
        }
    };

    const handleDragOver = (e: DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
    };

    const handleDragLeave = (e: DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        dragCounter.current -= 1;
        if (dragCounter.current === 0) {
            setIsDragging(false);
        }
    };

    const handleDrop = (e: DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        dragCounter.current = 0;
        setIsDragging(false);

        if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
            const file = e.dataTransfer.files[0];
            if (!file.type.startsWith('image/')) {
                onError(new Error('Choose an image file to continue.'));
                return;
            }
            if (containerRef.current) {
                const inputElement = containerRef.current.querySelector('input[type="file"]') as HTMLInputElement;
                if (inputElement) {
                    const dataTransfer = new DataTransfer();
                    dataTransfer.items.add(file);
                    inputElement.files = dataTransfer.files;

                    // Trigger change event to let IKUpload know
                    const event = new Event('change', { bubbles: true });
                    inputElement.dispatchEvent(event);
                }
            }
        }
    };

    return (
        <div
            ref={containerRef}
            className={`card relative overflow-hidden transition-colors border-2 ${isDragging
                ? 'border-primary bg-primary/5 border-dashed'
                : 'border-transparent'
                }`}
            onDragEnter={handleDragEnter}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
        >
            <div className={`p-4 ${isDragging ? 'pointer-events-none' : ''}`}>
                <h2 className="card-title mb-4">{title}</h2>
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                    <IKContext publicKey={publicKey} urlEndpoint={endpoint} authenticator={authenticator}>
                        <IKUpload
                            aria-label="Choose an image to upload"
                            accept="image/*"
                            className="file-input file-input-bordered file-input-primary w-full max-w-xs cursor-pointer"
                            fileName={fileName}
                            useUniqueFileName
                            isPrivateFile={false}
                            tags={[uploadTag]}
                            onSuccess={onSuccess}
                            onError={onError}
                        />
                    </IKContext>
                    <span className="text-sm text-foreground/60">
                        (drag and drop)
                    </span>
                </div>
                {displayImageUrl && (
                    <div className="mt-4 break-all rounded-md bg-elev/50 p-2 text-xs text-muted">
                        {displayImageUrl}
                    </div>
                )}
            </div>
        </div>
    );
}