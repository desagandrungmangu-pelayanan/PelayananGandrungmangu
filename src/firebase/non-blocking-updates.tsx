'use client';
    
import {
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  CollectionReference,
  DocumentReference,
  SetOptions,
} from 'firebase/firestore';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';
import { invalidateDocCache } from '@/firebase/firestore/use-doc';
import { invalidateCollectionCache } from '@/firebase/firestore/use-collection';

function invalidateRefCaches(docRef: DocumentReference) {
  try {
    invalidateDocCache(docRef.path);
    if (docRef.parent?.path) {
      invalidateCollectionCache(docRef.parent.path);
    }
  } catch {
    // ignore
  }
}

/**
 * Initiates a setDoc operation for a document reference.
 * Does NOT await the write operation internally.
 */
export function setDocumentNonBlocking(docRef: DocumentReference, data: any, options: SetOptions) {
  invalidateRefCaches(docRef);
  setDoc(docRef, data, options)
    .then(() => invalidateRefCaches(docRef))
    .catch(error => {
      errorEmitter.emit(
        'permission-error',
        new FirestorePermissionError({
          path: docRef.path,
          operation: 'write', // or 'create'/'update' based on options
          requestResourceData: data,
        })
      );
    });
  // Execution continues immediately
}


/**
 * Initiates an addDoc operation for a collection reference.
 * Does NOT await the write operation internally.
 * Returns the Promise for the new doc ref, but typically not awaited by caller.
 */
export function addDocumentNonBlocking(colRef: CollectionReference, data: any) {
  invalidateCollectionCache(colRef.path);
  const promise = addDoc(colRef, data)
    .then(res => {
      invalidateCollectionCache(colRef.path);
      return res;
    })
    .catch(error => {
      errorEmitter.emit(
        'permission-error',
        new FirestorePermissionError({
          path: colRef.path,
          operation: 'create',
          requestResourceData: data,
        })
      );
    });
  return promise;
}


/**
 * Initiates an updateDoc operation for a document reference.
 * Does NOT await the write operation internally.
 */
export function updateDocumentNonBlocking(docRef: DocumentReference, data: any) {
  invalidateRefCaches(docRef);
  updateDoc(docRef, data)
    .then(() => invalidateRefCaches(docRef))
    .catch(error => {
      errorEmitter.emit(
        'permission-error',
        new FirestorePermissionError({
          path: docRef.path,
          operation: 'update',
          requestResourceData: data,
        })
      );
    });
}


/**
 * Initiates a deleteDoc operation for a document reference.
 * Does NOT await the write operation internally.
 */
export function deleteDocumentNonBlocking(docRef: DocumentReference) {
  invalidateRefCaches(docRef);
  deleteDoc(docRef)
    .then(() => invalidateRefCaches(docRef))
    .catch(error => {
      errorEmitter.emit(
        'permission-error',
        new FirestorePermissionError({
          path: docRef.path,
          operation: 'delete',
        })
      );
    });
}