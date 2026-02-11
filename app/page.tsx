'use client'

import { useState } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { FiEdit, FiImage, FiCopy, FiDownload, FiRefreshCw, FiChevronDown, FiChevronUp, FiCheck } from 'react-icons/fi'

// Agent configuration
const LINKEDIN_POST_AGENT_ID = '698c4c5cdbf02001f7af652b'

// Tone options
const TONE_OPTIONS = ['Professional', 'Casual', 'Inspirational', 'Thought Leadership'] as const
type ToneType = typeof TONE_OPTIONS[number]

// TypeScript interfaces based on agent response structure
interface GeneratedPost {
  post_text?: string
  character_count?: number
  tone_used?: string
  image_prompt?: string
  key_points_included?: string[]
}

interface ArtifactFile {
  url?: string
  file_url?: string
  name?: string
  format_type?: string
}

// Markdown renderer for post text
function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### '))
          return (
            <h4 key={i} className="font-semibold text-sm mt-3 mb-1">
              {line.slice(4)}
            </h4>
          )
        if (line.startsWith('## '))
          return (
            <h3 key={i} className="font-semibold text-base mt-3 mb-1">
              {line.slice(3)}
            </h3>
          )
        if (line.startsWith('# '))
          return (
            <h2 key={i} className="font-bold text-lg mt-4 mb-2">
              {line.slice(2)}
            </h2>
          )
        if (line.startsWith('- ') || line.startsWith('* '))
          return (
            <li key={i} className="ml-4 list-disc text-sm">
              {formatInline(line.slice(2))}
            </li>
          )
        if (/^\d+\.\s/.test(line))
          return (
            <li key={i} className="ml-4 list-decimal text-sm">
              {formatInline(line.replace(/^\d+\.\s/, ''))}
            </li>
          )
        if (!line.trim()) return <div key={i} className="h-1" />
        return (
          <p key={i} className="text-sm">
            {formatInline(line)}
          </p>
        )
      })}
    </div>
  )
}

function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? (
      <strong key={i} className="font-semibold">
        {part}
      </strong>
    ) : (
      part
    )
  )
}

export default function Home() {
  // Form state
  const [topic, setTopic] = useState('')
  const [selectedTone, setSelectedTone] = useState<ToneType>('Professional')
  const [keyPoints, setKeyPoints] = useState('')
  const [showKeyPoints, setShowKeyPoints] = useState(false)

  // Generation state
  const [isGenerating, setIsGenerating] = useState(false)
  const [generatedPost, setGeneratedPost] = useState<GeneratedPost | null>(null)
  const [generatedImageUrl, setGeneratedImageUrl] = useState<string | null>(null)
  const [imageError, setImageError] = useState(false)

  // UI feedback state
  const [copySuccess, setCopySuccess] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Generate post and image
  const handleGenerate = async () => {
    if (!topic.trim()) {
      setError('Please enter a topic for your post')
      return
    }

    if (topic.trim().length < 20) {
      setError('Please provide more details about your post topic (at least 20 characters)')
      return
    }

    setIsGenerating(true)
    setGeneratedPost(null)
    setGeneratedImageUrl(null)
    setImageError(false)
    setError(null)
    setCopySuccess(false)

    try {
      const message = `Generate a LinkedIn post about: ${topic}. Use ${selectedTone} tone.${keyPoints.trim() ? ` Include these key points: ${keyPoints}` : ''}`

      const result = await callAIAgent(message, LINKEDIN_POST_AGENT_ID)

      if (result.success) {
        // Get post data from response.result
        const postData = result?.response?.result || {}
        setGeneratedPost(postData)

        // Get image from module_outputs.artifact_files (TOP LEVEL)
        const artifactFiles = result?.module_outputs?.artifact_files
        if (Array.isArray(artifactFiles) && artifactFiles.length > 0) {
          const imageUrl = artifactFiles[0]?.url || artifactFiles[0]?.file_url
          if (imageUrl) {
            setGeneratedImageUrl(imageUrl)
          }
        }
      } else {
        setError('Failed to generate post. Please try again.')
      }
    } catch (err) {
      console.error('Generation error:', err)
      setError('An error occurred while generating your post. Please try again.')
    } finally {
      setIsGenerating(false)
    }
  }

  // Regenerate with same inputs
  const handleRegenerate = () => {
    handleGenerate()
  }

  // Copy post text to clipboard
  const handleCopyPost = async () => {
    if (generatedPost?.post_text) {
      try {
        await navigator.clipboard.writeText(generatedPost.post_text)
        setCopySuccess(true)
        setTimeout(() => setCopySuccess(false), 2000)
      } catch (err) {
        console.error('Copy failed:', err)
      }
    }
  }

  // Download generated image
  const handleDownloadImage = () => {
    if (generatedImageUrl) {
      const link = document.createElement('a')
      link.href = generatedImageUrl
      link.download = 'linkedin-post-image.png'
      link.click()
    }
  }

  // Character count indicator
  const getCharacterCountColor = (count: number) => {
    if (count >= 1300 && count <= 2000) return 'text-green-600'
    if (count >= 1000 && count < 1300) return 'text-amber-600'
    if (count > 2000 && count <= 2500) return 'text-amber-600'
    return 'text-[hsl(20,40%,15%)]'
  }

  return (
    <div
      className="min-h-screen font-sans"
      style={{
        background: 'linear-gradient(135deg, hsl(30 50% 97%) 0%, hsl(20 45% 95%) 35%, hsl(40 40% 96%) 70%, hsl(15 35% 97%) 100%)',
      }}
    >
      <div className="container mx-auto px-4 py-12 max-w-6xl">
        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-[hsl(20,40%,10%)] mb-3 tracking-tight">
            LinkedIn Post Generator
          </h1>
          <p className="text-lg text-[hsl(20,25%,45%)] font-medium">
            Create engaging posts with AI-generated visuals
          </p>
        </div>

        {/* Input Card */}
        <div className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] rounded-[0.875rem] shadow-md p-8 mb-8">
          <div className="space-y-6">
            {/* Topic Input */}
            <div>
              <label className="flex items-center gap-2 text-[hsl(20,40%,10%)] font-medium mb-3">
                <FiEdit className="text-[hsl(24,95%,53%)]" />
                What's your post about?
              </label>
              <textarea
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="Enter your post topic or idea (e.g., 'AI trends in 2024', 'Leadership lessons from my career', 'Product launch announcement')..."
                className="w-full bg-[hsl(30,40%,98%)] border border-[hsl(30,35%,88%)] rounded-[0.875rem] px-4 py-3 text-[hsl(20,40%,10%)] focus:ring-2 focus:ring-[hsl(24,95%,53%)] focus:outline-none resize-none transition-all"
                rows={4}
              />
              {topic.length > 0 && topic.length < 20 && (
                <p className="text-sm text-amber-600 mt-2">
                  Please provide more details (at least 20 characters)
                </p>
              )}
            </div>

            {/* Tone Selector */}
            <div>
              <label className="block text-[hsl(20,40%,10%)] font-medium mb-3">
                Select Tone
              </label>
              <div className="flex flex-wrap gap-3">
                {TONE_OPTIONS.map((tone) => (
                  <button
                    key={tone}
                    onClick={() => setSelectedTone(tone)}
                    className={`rounded-full px-6 py-2 font-medium transition-all ${
                      selectedTone === tone
                        ? 'bg-[hsl(24,95%,53%)] text-[hsl(30,40%,98%)] shadow-md'
                        : 'bg-[hsl(30,35%,92%)] text-[hsl(20,40%,15%)] hover:bg-[hsl(30,35%,88%)]'
                    }`}
                  >
                    {tone}
                  </button>
                ))}
              </div>
            </div>

            {/* Key Points (Collapsible) */}
            <div>
              <button
                onClick={() => setShowKeyPoints(!showKeyPoints)}
                className="flex items-center gap-2 text-[hsl(20,40%,10%)] font-medium hover:text-[hsl(24,95%,53%)] transition-colors"
              >
                {showKeyPoints ? <FiChevronUp /> : <FiChevronDown />}
                Key Points to Include (Optional)
              </button>
              {showKeyPoints && (
                <textarea
                  value={keyPoints}
                  onChange={(e) => setKeyPoints(e.target.value)}
                  placeholder="Enter key points, one per line..."
                  className="w-full mt-3 bg-[hsl(30,40%,98%)] border border-[hsl(30,35%,88%)] rounded-[0.875rem] px-4 py-3 text-[hsl(20,40%,10%)] focus:ring-2 focus:ring-[hsl(24,95%,53%)] focus:outline-none resize-none transition-all"
                  rows={3}
                />
              )}
            </div>

            {/* Error Message */}
            {error && (
              <div className="bg-red-50 border border-red-200 rounded-[0.875rem] px-4 py-3 text-red-700 text-sm">
                {error}
              </div>
            )}

            {/* Generate Button */}
            <button
              onClick={handleGenerate}
              disabled={isGenerating || !topic.trim() || topic.trim().length < 20}
              className="w-full bg-[hsl(24,95%,53%)] text-[hsl(30,40%,98%)] hover:bg-[hsl(24,95%,48%)] disabled:bg-[hsl(30,30%,90%)] disabled:text-[hsl(20,25%,45%)] rounded-[0.875rem] px-8 py-4 font-medium shadow-md transition-all disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {isGenerating ? (
                <>
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Generating Post & Image...
                </>
              ) : (
                <>
                  <FiImage />
                  Generate Post
                </>
              )}
            </button>
          </div>
        </div>

        {/* Loading Skeleton */}
        {isGenerating && (
          <div className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] rounded-[0.875rem] shadow-md p-8 animate-pulse">
            <div className="space-y-6">
              {/* Image skeleton */}
              <div className="w-full aspect-video bg-[hsl(30,30%,90%)] rounded-[0.875rem]" />
              {/* Text skeleton */}
              <div className="space-y-3">
                <div className="h-4 bg-[hsl(30,30%,90%)] rounded-full w-3/4" />
                <div className="h-4 bg-[hsl(30,30%,90%)] rounded-full w-full" />
                <div className="h-4 bg-[hsl(30,30%,90%)] rounded-full w-5/6" />
              </div>
            </div>
          </div>
        )}

        {/* Output Preview Card */}
        {!isGenerating && generatedPost && (
          <div className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] rounded-[0.875rem] shadow-md p-8">
            <div className="space-y-6">
              {/* Generated Image */}
              {generatedImageUrl && !imageError && (
                <div className="w-full aspect-video bg-[hsl(30,30%,90%)] rounded-[0.875rem] overflow-hidden border border-[hsl(30,35%,88%)]">
                  <img
                    src={generatedImageUrl}
                    alt="Generated LinkedIn post visual"
                    className="w-full h-full object-cover"
                    onError={() => setImageError(true)}
                  />
                </div>
              )}

              {generatedImageUrl && imageError && (
                <div className="w-full aspect-video bg-[hsl(30,30%,90%)] rounded-[0.875rem] flex items-center justify-center border border-[hsl(30,35%,88%)]">
                  <p className="text-[hsl(20,25%,45%)] text-sm">Image failed to load</p>
                </div>
              )}

              {/* Post Text Preview */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-lg font-semibold text-[hsl(20,40%,10%)]">Your Post</h3>
                  {generatedPost?.character_count !== undefined && (
                    <div className={`text-sm font-medium ${getCharacterCountColor(generatedPost.character_count)}`}>
                      {generatedPost.character_count} characters
                      {generatedPost.character_count >= 1300 && generatedPost.character_count <= 2000 && (
                        <span className="ml-2 text-green-600">(Optimal)</span>
                      )}
                    </div>
                  )}
                </div>
                <div className="bg-[hsl(30,40%,98%)] border border-[hsl(30,35%,88%)] rounded-[0.875rem] p-6 max-h-96 overflow-y-auto">
                  {generatedPost?.post_text ? (
                    <div className="prose prose-sm max-w-none text-[hsl(20,40%,10%)] leading-relaxed whitespace-pre-wrap">
                      {generatedPost.post_text}
                    </div>
                  ) : (
                    <p className="text-[hsl(20,25%,45%)]">No post text generated</p>
                  )}
                </div>
              </div>

              {/* Metadata (Tone, Image Prompt, Key Points) */}
              {(generatedPost?.tone_used || generatedPost?.image_prompt || (Array.isArray(generatedPost?.key_points_included) && generatedPost.key_points_included.length > 0)) && (
                <div className="space-y-3 pt-4 border-t border-[hsl(30,35%,88%)]">
                  {generatedPost?.tone_used && (
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-[hsl(20,25%,45%)]">Tone:</span>
                      <span className="inline-block bg-[hsl(30,35%,92%)] text-[hsl(20,40%,15%)] rounded-full px-3 py-1 text-sm font-medium">
                        {generatedPost.tone_used}
                      </span>
                    </div>
                  )}

                  {Array.isArray(generatedPost?.key_points_included) && generatedPost.key_points_included.length > 0 && (
                    <div>
                      <span className="text-sm font-medium text-[hsl(20,25%,45%)] block mb-2">Key Points Included:</span>
                      <ul className="list-disc list-inside space-y-1">
                        {generatedPost.key_points_included.map((point, idx) => (
                          <li key={idx} className="text-sm text-[hsl(20,40%,15%)]">{point}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {generatedPost?.image_prompt && (
                    <div>
                      <span className="text-sm font-medium text-[hsl(20,25%,45%)] block mb-2">Image Prompt:</span>
                      <p className="text-sm text-[hsl(20,40%,15%)] bg-[hsl(30,40%,98%)] rounded-lg p-3 border border-[hsl(30,35%,88%)]">
                        {generatedPost.image_prompt}
                      </p>
                    </div>
                  )}
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex flex-wrap gap-3 pt-4">
                <button
                  onClick={handleRegenerate}
                  disabled={isGenerating}
                  className="flex items-center gap-2 bg-[hsl(30,35%,92%)] text-[hsl(20,40%,15%)] hover:bg-[hsl(30,35%,88%)] disabled:bg-[hsl(30,30%,90%)] disabled:text-[hsl(20,25%,45%)] rounded-[0.875rem] px-6 py-3 font-medium transition-all disabled:cursor-not-allowed"
                >
                  <FiRefreshCw className={isGenerating ? 'animate-spin' : ''} />
                  Regenerate
                </button>

                <button
                  onClick={handleCopyPost}
                  disabled={!generatedPost?.post_text}
                  className="flex items-center gap-2 bg-[hsl(30,35%,92%)] text-[hsl(20,40%,15%)] hover:bg-[hsl(30,35%,88%)] disabled:bg-[hsl(30,30%,90%)] disabled:text-[hsl(20,25%,45%)] rounded-[0.875rem] px-6 py-3 font-medium transition-all disabled:cursor-not-allowed"
                >
                  {copySuccess ? (
                    <>
                      <FiCheck className="text-green-600" />
                      <span className="text-green-600">Copied!</span>
                    </>
                  ) : (
                    <>
                      <FiCopy />
                      Copy Post
                    </>
                  )}
                </button>

                <button
                  onClick={handleDownloadImage}
                  disabled={!generatedImageUrl || imageError}
                  className="flex items-center gap-2 bg-[hsl(30,35%,92%)] text-[hsl(20,40%,15%)] hover:bg-[hsl(30,35%,88%)] disabled:bg-[hsl(30,30%,90%)] disabled:text-[hsl(20,25%,45%)] rounded-[0.875rem] px-6 py-3 font-medium transition-all disabled:cursor-not-allowed"
                >
                  <FiDownload />
                  Download Image
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Agent Info Footer */}
        <div className="mt-12 text-center">
          <div className="inline-block backdrop-blur-[16px] bg-white/75 border border-white/[0.18] rounded-[0.875rem] px-6 py-3">
            <p className="text-sm text-[hsl(20,25%,45%)]">
              Powered by <span className="font-semibold text-[hsl(24,95%,53%)]">LinkedIn Post Agent</span>
              <span className="mx-2">•</span>
              <span className="text-xs">ID: {LINKEDIN_POST_AGENT_ID}</span>
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
