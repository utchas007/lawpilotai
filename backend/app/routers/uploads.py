import os
from uuid import uuid4

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Module, ModuleUpload
from app.schemas import ModuleUploadOut, UploadOut

router = APIRouter(prefix='/uploads', tags=['uploads'])


@router.post('', response_model=UploadOut)
async def upload_file(file: UploadFile = File(...)) -> UploadOut:
    os.makedirs('uploads', exist_ok=True)
    ext = ''
    if file.filename and '.' in file.filename:
        ext = '.' + file.filename.rsplit('.', 1)[1]
    saved_name = f'{uuid4().hex}{ext}'
    saved_path = os.path.join('uploads', saved_name)

    with open(saved_path, 'wb') as f:
        f.write(await file.read())

    return UploadOut(filename=file.filename or 'unknown', saved_as=saved_name)


@router.post('/module', response_model=ModuleUploadOut)
async def upload_module_file(
    module_id: int = Form(...),
    week_number: int = Form(1),
    upload_type: str = Form('reading'),
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
) -> ModuleUploadOut:
    module = db.query(Module).filter(Module.id == module_id).first()
    if not module:
        raise HTTPException(status_code=404, detail='Module not found')

    os.makedirs('uploads', exist_ok=True)
    ext = ''
    if file.filename and '.' in file.filename:
        ext = '.' + file.filename.rsplit('.', 1)[1]
    saved_name = f'{uuid4().hex}{ext}'
    saved_path = os.path.join('uploads', saved_name)

    with open(saved_path, 'wb') as f:
        f.write(await file.read())

    row = ModuleUpload(
        module_id=module_id,
        week_number=week_number,
        upload_type=upload_type[:40],
        original_filename=file.filename or 'unknown',
        saved_as=saved_name,
    )
    db.add(row)
    db.commit()
    db.refresh(row)

    return ModuleUploadOut(
        id=row.id,
        module_id=row.module_id,
        week_number=row.week_number,
        upload_type=row.upload_type,
        original_filename=row.original_filename,
        saved_as=row.saved_as,
    )


@router.get('/module/{module_id}', response_model=list[ModuleUploadOut])
def list_module_uploads(module_id: int, db: Session = Depends(get_db)) -> list[ModuleUploadOut]:
    module = db.query(Module).filter(Module.id == module_id).first()
    if not module:
        raise HTTPException(status_code=404, detail='Module not found')

    rows = (
        db.query(ModuleUpload)
        .filter(ModuleUpload.module_id == module_id)
        .order_by(ModuleUpload.week_number.asc(), ModuleUpload.id.desc())
        .all()
    )
    return [
        ModuleUploadOut(
            id=r.id,
            module_id=r.module_id,
            week_number=r.week_number,
            upload_type=r.upload_type,
            original_filename=r.original_filename,
            saved_as=r.saved_as,
        )
        for r in rows
    ]
