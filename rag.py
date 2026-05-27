from langchain_community.document_loaders import PyPDFLoader
from langchain_text_splitters import RecursiveCharacterTextSplitter
from langchain_community.vectorstores import Chroma
from langchain_ollama import OllamaEmbeddings
from langchain_ollama import ChatOllama
from langchain_classic.chains import RetrievalQA

# LOAD PDF
loader = PyPDFLoader("sample.pdf")
documents = loader.load()

# SPLIT TEXT
text_splitter = RecursiveCharacterTextSplitter(
    chunk_size=1000,
    chunk_overlap=200
)

docs = text_splitter.split_documents(documents)

# CREATE EMBEDDINGS
embeddings = OllamaEmbeddings(
    model="nomic-embed-text"
)

# STORE IN VECTOR DB
vectorstore = Chroma.from_documents(
    documents=docs,
    embedding=embeddings,
    persist_directory="./db"
)

# RETRIEVER
retriever = vectorstore.as_retriever()

# LLM
llm = ChatOllama(
    model="llama3"
)

# QA CHAIN
qa_chain = RetrievalQA.from_chain_type(
    llm=llm,
    retriever=retriever
)

print("\nPDF RAG READY!\n")

while True:
    question = input("Ask Question: ")

    if question.lower() == "exit":
        break

    response = qa_chain.invoke(question)

    print("\nAnswer:")
    print(response["result"])
    print("\n")
