"use client";

import * as React from "react";
import {
  Download,
  MoreHorizontal,
  Share2,
  Star,
  Pencil,
  FolderInput,
  Trash2,
  RotateCcw,
  Info,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Checkbox } from "@/components/ui/checkbox";
import { FileIcon, FileType } from "@/components/ui/file-icon";
import { IconButton } from "@/components/ui/icon-button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";

export interface FileItem {
  id: string;
  name: string;
  type: FileType;
  updatedAt: string;
  size?: string;
  isFolder?: boolean;
  starred?: boolean;
}

export interface FileRowProps {
  file: FileItem;
  selected?: boolean;
  isTrash?: boolean;
  onSelect?: (selected: boolean) => void;
  onOpen?: (file: FileItem) => void;
  onDownload?: (file: FileItem) => void;
  onShare?: (file: FileItem) => void;
  onRename?: (file: FileItem) => void;
  onToggleStar?: (file: FileItem) => void;
  onMove?: (file: FileItem) => void;
  onDetails?: (file: FileItem) => void;
  onDelete?: (file: FileItem) => void;
  onRestore?: (file: FileItem) => void;
  onPermanentDelete?: (file: FileItem) => void;
  className?: string;
}

export function FileRow({
  file,
  selected = false,
  isTrash = false,
  onSelect,
  onOpen,
  onDownload,
  onShare,
  onRename,
  onToggleStar,
  onMove,
  onDetails,
  onDelete,
  onRestore,
  onPermanentDelete,
  className,
}: FileRowProps) {
  const rowContent = (
    <div
      role="row"
      aria-selected={selected}
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" && !isTrash) onOpen?.(file);
      }}
      onDoubleClick={() => {
        if (!isTrash) onOpen?.(file);
      }}
      className={cn(
        "group relative flex items-center h-[38px] px-3 gap-3 text-xs select-none border-b border-border-subtle transition-colors focus-ring",
        selected
          ? "bg-accent-subtle/70 text-text-primary"
          : "hover:bg-bg-subtle/70 bg-bg-surface text-text-primary",
        className
      )}
    >
      {/* Checkbox */}
      <div
        className={cn(
          "flex items-center shrink-0 transition-opacity",
          selected
            ? "opacity-100"
            : "opacity-0 group-hover:opacity-100 focus-within:opacity-100"
        )}
        onClick={(e) => e.stopPropagation()}
      >
        <Checkbox
          checked={selected}
          onCheckedChange={(checked) => onSelect?.(Boolean(checked))}
          aria-label={`${file.name} seç`}
        />
      </div>

      {/* File / Folder Icon */}
      <div className="shrink-0 flex items-center">
        <FileIcon type={file.type} size="sm" />
      </div>

      {/* File Name */}
      <div className="flex-1 min-w-0 pr-2 flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => {
            if (!isTrash) onOpen?.(file);
          }}
          className={cn(
            "text-left font-medium text-text-primary truncate block max-w-full",
            !isTrash &&
              "hover:underline decoration-border-default underline-offset-2 cursor-pointer",
            isTrash && "cursor-default text-text-secondary"
          )}
        >
          {file.name}
        </button>
        {file.starred && !isTrash && (
          <Star
            className="h-3 w-3 shrink-0 text-warning fill-warning"
            strokeWidth={1.75}
            aria-label="Yıldızlı"
          />
        )}
      </div>

      {/* Modified date */}
      <div className="w-28 shrink-0 text-text-tertiary text-[11px] hidden sm:block truncate">
        {file.updatedAt}
      </div>

      {/* Size */}
      <div className="w-20 shrink-0 text-text-tertiary text-[11px] text-right font-mono hidden md:block">
        {file.size || "—"}
      </div>

      {/* Actions (hover & focus visible) */}
      <div
        className="shrink-0 flex items-center gap-0.5 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity"
        onClick={(e) => e.stopPropagation()}
      >
        {isTrash ? (
          <>
            {onRestore && (
              <IconButton
                size="sm"
                variant="ghost"
                aria-label="Geri yükle"
                title="Geri yükle"
                onClick={() => onRestore(file)}
              >
                <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
              </IconButton>
            )}
            {onPermanentDelete && (
              <IconButton
                size="sm"
                variant="ghost"
                aria-label="Kalıcı olarak sil"
                title="Kalıcı olarak sil"
                onClick={() => onPermanentDelete(file)}
                className="text-danger hover:text-danger hover:bg-danger-subtle"
              >
                <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
              </IconButton>
            )}
          </>
        ) : (
          <>
            {onToggleStar && (
              <IconButton
                size="sm"
                variant="ghost"
                aria-label={file.starred ? "Yıldızı kaldır" : "Yıldızla"}
                title={file.starred ? "Yıldızı kaldır" : "Yıldızla"}
                onClick={() => onToggleStar(file)}
              >
                <Star
                  className={cn(
                    "h-3.5 w-3.5",
                    file.starred ? "text-warning fill-warning" : ""
                  )}
                  strokeWidth={1.75}
                />
              </IconButton>
            )}
            <IconButton
              size="sm"
              variant="ghost"
              aria-label="Paylaş"
              title="Paylaş"
              onClick={() => onShare?.(file)}
            >
              <Share2 className="h-3.5 w-3.5" strokeWidth={1.75} />
            </IconButton>
            {!file.isFolder && (
              <IconButton
                size="sm"
                variant="ghost"
                aria-label="İndir"
                title="İndir"
                onClick={() => onDownload?.(file)}
              >
                <Download className="h-3.5 w-3.5" strokeWidth={1.75} />
              </IconButton>
            )}

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <IconButton size="sm" variant="ghost" aria-label="Diğer işlemler">
                  <MoreHorizontal className="h-3.5 w-3.5" strokeWidth={1.75} />
                </IconButton>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => onOpen?.(file)}>
                  {file.isFolder ? "Aç" : "Önizle"}
                </DropdownMenuItem>
                {!file.isFolder && onDownload && (
                  <DropdownMenuItem onClick={() => onDownload(file)}>
                    <Download className="h-3.5 w-3.5 mr-2 text-text-tertiary" strokeWidth={1.75} />
                    İndir
                  </DropdownMenuItem>
                )}
                {onShare && (
                  <DropdownMenuItem onClick={() => onShare(file)}>
                    <Share2 className="h-3.5 w-3.5 mr-2 text-text-tertiary" strokeWidth={1.75} />
                    Paylaş
                  </DropdownMenuItem>
                )}
                {onToggleStar && (
                  <DropdownMenuItem onClick={() => onToggleStar(file)}>
                    <Star className="h-3.5 w-3.5 mr-2 text-text-tertiary" strokeWidth={1.75} />
                    {file.starred ? "Yıldızı kaldır" : "Yıldızla"}
                  </DropdownMenuItem>
                )}
                {onRename && (
                  <DropdownMenuItem onClick={() => onRename(file)}>
                    <Pencil className="h-3.5 w-3.5 mr-2 text-text-tertiary" strokeWidth={1.75} />
                    Yeniden adlandır
                  </DropdownMenuItem>
                )}
                {onMove && (
                  <DropdownMenuItem onClick={() => onMove(file)}>
                    <FolderInput className="h-3.5 w-3.5 mr-2 text-text-tertiary" strokeWidth={1.75} />
                    Taşı
                  </DropdownMenuItem>
                )}
                {onDetails && (
                  <DropdownMenuItem onClick={() => onDetails(file)}>
                    <Info className="h-3.5 w-3.5 mr-2 text-text-tertiary" strokeWidth={1.75} />
                    Ayrıntılar
                  </DropdownMenuItem>
                )}
                {onDelete && (
                  <>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem danger onClick={() => onDelete(file)}>
                      <Trash2 className="h-3.5 w-3.5 mr-2" strokeWidth={1.75} />
                      Çöp kutusuna taşı
                    </DropdownMenuItem>
                  </>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </>
        )}
      </div>
    </div>
  );

  return (
    <ContextMenu>
      <ContextMenuTrigger asChild>{rowContent}</ContextMenuTrigger>
      <ContextMenuContent>
        {isTrash ? (
          <>
            {onRestore && (
              <ContextMenuItem onClick={() => onRestore(file)}>
                <RotateCcw className="h-3.5 w-3.5 mr-2 text-text-tertiary" strokeWidth={1.75} />
                Geri yükle
              </ContextMenuItem>
            )}
            {onPermanentDelete && (
              <>
                <ContextMenuSeparator />
                <ContextMenuItem danger onClick={() => onPermanentDelete(file)}>
                  <Trash2 className="h-3.5 w-3.5 mr-2" strokeWidth={1.75} />
                  Kalıcı olarak sil
                </ContextMenuItem>
              </>
            )}
          </>
        ) : (
          <>
            <ContextMenuItem onClick={() => onOpen?.(file)}>
              {file.isFolder ? "Aç" : "Önizle"}
            </ContextMenuItem>
            {!file.isFolder && onDownload && (
              <ContextMenuItem onClick={() => onDownload(file)}>
                <Download className="h-3.5 w-3.5 mr-2 text-text-tertiary" strokeWidth={1.75} />
                İndir
              </ContextMenuItem>
            )}
            {onShare && (
              <ContextMenuItem onClick={() => onShare(file)}>
                <Share2 className="h-3.5 w-3.5 mr-2 text-text-tertiary" strokeWidth={1.75} />
                Paylaş
              </ContextMenuItem>
            )}
            {onToggleStar && (
              <ContextMenuItem onClick={() => onToggleStar(file)}>
                <Star className="h-3.5 w-3.5 mr-2 text-text-tertiary" strokeWidth={1.75} />
                {file.starred ? "Yıldızı kaldır" : "Yıldızla"}
              </ContextMenuItem>
            )}
            {onRename && (
              <ContextMenuItem onClick={() => onRename(file)}>
                <Pencil className="h-3.5 w-3.5 mr-2 text-text-tertiary" strokeWidth={1.75} />
                Yeniden adlandır
              </ContextMenuItem>
            )}
            {onMove && (
              <ContextMenuItem onClick={() => onMove(file)}>
                <FolderInput className="h-3.5 w-3.5 mr-2 text-text-tertiary" strokeWidth={1.75} />
                Taşı
              </ContextMenuItem>
            )}
            {onDetails && (
              <ContextMenuItem onClick={() => onDetails(file)}>
                <Info className="h-3.5 w-3.5 mr-2 text-text-tertiary" strokeWidth={1.75} />
                Ayrıntılar
              </ContextMenuItem>
            )}
            {onDelete && (
              <>
                <ContextMenuSeparator />
                <ContextMenuItem danger onClick={() => onDelete(file)}>
                  <Trash2 className="h-3.5 w-3.5 mr-2" strokeWidth={1.75} />
                  Çöp kutusuna taşı
                </ContextMenuItem>
              </>
            )}
          </>
        )}
      </ContextMenuContent>
    </ContextMenu>
  );
}
