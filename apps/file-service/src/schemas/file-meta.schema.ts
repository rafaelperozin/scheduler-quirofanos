import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type FileMetaDocument = HydratedDocument<FileMeta>;

@Schema({ timestamps: true })
export class FileMeta {
  @Prop({ required: true, index: true })
  reservationId: string;

  @Prop({ required: true })
  uploaderId: string;

  @Prop({ required: true })
  s3Key: string;

  @Prop({ required: true })
  contentType: string;

  @Prop({ required: true })
  size: number;

  @Prop()
  createdAt: Date;

  @Prop()
  updatedAt: Date;
}

export const FileMetaSchema = SchemaFactory.createForClass(FileMeta);

FileMetaSchema.index({ reservationId: 1, createdAt: -1 });
