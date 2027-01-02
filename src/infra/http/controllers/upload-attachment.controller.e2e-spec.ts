import { Uploader } from '@/domain/forum/application/storage/uploader'
import { AppModule } from '@/infra/app.module'
import { DatabaseModule } from '@/infra/database/database.module'
import { INestApplication } from '@nestjs/common'
import { JwtService } from '@nestjs/jwt'
import { Test } from '@nestjs/testing'
import request from 'supertest'
import { StudentFactory } from 'test/factories/make-student'
import { FakeUploader } from 'test/storage/fake-uploader'

// 1x1 PNG: the API checks the file content, not only its extension
const samplePng = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
    'base64',
)

describe('Upload Attachment (e2e)', () => {
    let app: INestApplication
    let studentFactory: StudentFactory
    let jwt: JwtService
    let uploader: FakeUploader

    beforeAll(async () => {
        uploader = new FakeUploader()

        const moduleRef = await Test.createTestingModule({
            imports: [AppModule, DatabaseModule],
            providers: [StudentFactory]
        })
            .overrideProvider(Uploader)
            .useValue(uploader)
            .compile()

        app = moduleRef.createNestApplication()

        studentFactory = moduleRef.get(StudentFactory)
        jwt = moduleRef.get(JwtService)

        await app.init()
    })

    test('[POST] /attachments', async () => {
        const user = await studentFactory.makePrismaStudent()

        const accessToken = jwt.sign({ sub: user.id.toString() })

        const response = await request(app.getHttpServer())
            .post('/attachments')
            .set('Authorization', `Bearer ${accessToken}`)
            .attach('file', samplePng, {
                filename: 'sample-upload.png',
                contentType: 'image/png',
            })

        expect(response.statusCode).toBe(201)
        expect(response.body).toEqual({
            attachment_id: expect.any(String)
        })
        expect(uploader.uploads).toHaveLength(1)
    })
})
