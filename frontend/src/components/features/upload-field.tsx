import { ImagePlus, Trash2, UploadCloud } from 'lucide-react';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

type UploadFieldProps = {
    files: File[];
    onChange: (files: File[]) => void;
    maxFiles?: number;
    maxSizeMb?: number;
    accept?: string;
    disabled?: boolean;
    error?: string;
    className?: string;
};

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

export function UploadField({
    files,
    onChange,
    maxFiles = 5,
    maxSizeMb = 5,
    accept = 'image/jpeg,image/png,image/webp',
    disabled = false,
    error,
    className,
}: UploadFieldProps) {
    const inputId = useId();
    const inputRef = useRef<HTMLInputElement | null>(null);
    const [localError, setLocalError] = useState<string | null>(null);

    const previews = useMemo(
        () =>
            files.map((file) => ({
                file,
                url: URL.createObjectURL(file),
            })),
        [files],
    );

    useEffect(() => {
        return () => {
            previews.forEach((item) => URL.revokeObjectURL(item.url));
        };
    }, [previews]);

    function handleSelectFiles(selectedList: FileList | null) {
        if (!selectedList || disabled) {
            return;
        }

        setLocalError(null);
        const incoming = Array.from(selectedList);
        const maxBytes = maxSizeMb * 1024 * 1024;
        const validFiles: File[] = [];

        for (const file of incoming) {
            if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
                setLocalError(
                    `Format "${file.name}" tidak didukung. Gunakan JPG, PNG, atau WebP.`,
                );
                continue;
            }
            if (file.size > maxBytes) {
                setLocalError(
                    `Ukuran "${file.name}" melebihi batas ${maxSizeMb} MB.`,
                );
                continue;
            }
            validFiles.push(file);
        }

        const combined = [...files, ...validFiles].slice(0, maxFiles);
        if (files.length + validFiles.length > maxFiles) {
            setLocalError(`Maksimal ${maxFiles} foto dapat diunggah.`);
        }

        onChange(combined);

        if (inputRef.current) {
            inputRef.current.value = '';
        }
    }

    function handleRemove(index: number) {
        const next = files.filter((_, i) => i !== index);
        setLocalError(null);
        onChange(next);
    }

    const displayError = error ?? localError;

    return (
        <div className={cn('space-y-3', className)}>
            <label
                htmlFor={inputId}
                className={cn(
                    'flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-border bg-surface-dim px-4 py-6 text-center transition-colors hover:border-primary/60 hover:bg-surface-container/50',
                    disabled && 'cursor-not-allowed opacity-60',
                    displayError && 'border-destructive/60',
                )}
            >
                <div className="mb-2 flex size-11 items-center justify-center rounded-full bg-primary/10 text-primary">
                    <UploadCloud className="size-5" aria-hidden="true" />
                </div>
                <p className="text-sm font-medium text-foreground">
                    Pilih atau ambil foto bukti
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                    JPG, PNG, WebP • Maks. {maxFiles} file, {maxSizeMb} MB/file
                </p>
                <input
                    ref={inputRef}
                    id={inputId}
                    type="file"
                    accept={accept}
                    capture="environment"
                    multiple
                    disabled={disabled || files.length >= maxFiles}
                    onChange={(e) => handleSelectFiles(e.target.files)}
                    className="sr-only"
                />
            </label>

            {displayError && (
                <p className="text-xs font-medium text-destructive" role="alert">
                    {displayError}
                </p>
            )}

            {previews.length > 0 && (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
                    {previews.map((item, index) => (
                        <div
                            key={`${item.file.name}-${index}`}
                            className="group relative overflow-hidden rounded-lg border border-border bg-card"
                        >
                            <img
                                src={item.url}
                                alt={`Pratinjau bukti ${index + 1}`}
                                loading="lazy"
                                decoding="async"
                                className="aspect-square w-full object-cover"
                            />
                            <Button
                                type="button"
                                variant="destructive"
                                size="icon"
                                onClick={() => handleRemove(index)}
                                aria-label={`Hapus foto ${item.file.name}`}
                                className="absolute right-1.5 top-1.5 size-7 rounded-full shadow-sm"
                            >
                                <Trash2 className="size-3.5" aria-hidden="true" />
                            </Button>
                            <div className="flex items-center gap-1 truncate px-2 py-1 text-[11px] text-muted-foreground">
                                <ImagePlus
                                    className="size-3 shrink-0"
                                    aria-hidden="true"
                                />
                                <span className="truncate">{item.file.name}</span>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
